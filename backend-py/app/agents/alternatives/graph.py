import json
from typing import Annotated, Optional

from langchain.chat_models import init_chat_model
from langchain_core.messages import HumanMessage, SystemMessage, ToolMessage
from langgraph.graph import END, START, StateGraph
from langgraph.graph.message import add_messages
from langgraph.prebuilt import ToolNode, tools_condition
from pydantic import BaseModel
from typing_extensions import TypedDict

from app.agents.alternatives.prompts import SYSTEM_PROMPT, build_user_prompt
from app.agents.alternatives.schemas import Alternative, AlternativesRequest, AlternativesResponse, Macros
from app.agents.alternatives.tools import PRODUCT_SEARCH_TOOL, TOOLS
from app.config import GEMINI_API_KEY, MODEL_NAME

llm = init_chat_model(
    MODEL_NAME,
    model_provider="google_genai",
    google_api_key=GEMINI_API_KEY,
)


class Choice(BaseModel):
    # Only to identify which searched product was picked; not sent to the app
    barcode: Optional[str] = None
    name: str
    category: Optional[str] = None
    subcategory: Optional[str] = None
    macros: Macros
    reason: str


class FinalAnswer(BaseModel):
    """What the model fills in. For a product the tools returned, its name, category,
    subcategory and macros are replaced with the real Open Food Facts data; the model's own
    values are only kept (as estimates) for foods that aren't a searched product."""
    choices: list[Choice]


# The agent node sees the tools and may call them; the respond node only formats the answer
llm_with_tools = llm.bind_tools(TOOLS)
structured_llm = llm.with_structured_output(FinalAnswer)


class State(TypedDict):
    messages: Annotated[list, add_messages]
    result: AlternativesResponse


async def agent(state: State):
    return {"messages": [await llm_with_tools.ainvoke(state["messages"])]}


def products_seen(messages: list) -> dict:
    """Every product the product-search tool returned in this run, keyed by barcode."""
    products = {}
    for m in messages:
        if isinstance(m, ToolMessage) and m.name == PRODUCT_SEARCH_TOOL:
            try:
                result = json.loads(m.content)
            except (TypeError, ValueError):
                continue
            for p in result.get("products", []):
                products[p["barcode"]] = p
    return products


async def respond(state: State):
    instruction = HumanMessage(
        "Give your final list of alternatives in the required format. For a product from the "
        "search results, copy its exact barcode. For any other food, leave the barcode empty and "
        "estimate its typical macros per 100 g and its Open Food Facts category and subcategory tags."
    )
    answer = await structured_llm.ainvoke(state["messages"] + [instruction])

    products = products_seen(state["messages"])
    by_name = {p["name"].strip().lower(): p for p in products.values()}
    alternatives, matched = [], 0
    for choice in answer.choices:
        # Barcode first; the exact name as a fallback in case the model mangled the barcode
        product = products.get((choice.barcode or "").strip()) or by_name.get(choice.name.strip().lower())
        if product:
            matched += 1
            alternatives.append(Alternative(
                name=product["name"],
                category=product["category"],
                subcategory=product["subcategory"],
                macros=product["macros"],
                reason=choice.reason,
            ))
        else:
            alternatives.append(Alternative(
                name=choice.name,
                category=choice.category,
                subcategory=choice.subcategory,
                macros=choice.macros,
                reason=choice.reason,
            ))
    print(f"Alternatives: {matched} real products, {len(alternatives) - matched} estimated "
          f"({len(products)} products returned by search)")
    return {"result": AlternativesResponse(alternatives=alternatives)}


# START -> agent -> (tool calls? -> tools -> agent ...) -> respond -> END
graph_builder = StateGraph(State)
graph_builder.add_node("agent", agent)
graph_builder.add_node("tools", ToolNode(TOOLS))
graph_builder.add_node("respond", respond)
graph_builder.add_edge(START, "agent")
# tools_condition routes to "tools" when the last message has tool calls, otherwise to END,
# which is mapped here to the respond node
graph_builder.add_conditional_edges("agent", tools_condition, {"tools": "tools", END: "respond"})
graph_builder.add_edge("tools", "agent")
graph_builder.add_edge("respond", END)
graph = graph_builder.compile()


async def run_alternatives_agent(req: AlternativesRequest) -> AlternativesResponse:
    state = await graph.ainvoke(
        {"messages": [SystemMessage(SYSTEM_PROMPT), HumanMessage(build_user_prompt(req.data))]},
        # Caps the agent <-> tools loop so a confused model can't loop forever. Each tool round
        # is 2 steps, so 14 leaves room for a few lookups (categories, subcategory, category)
        {"recursion_limit": 14},
    )
    return state["result"]


if __name__ == "__main__":
    import asyncio

    from app.schemas import ScannedData, UserProfile

    sample = AlternativesRequest(data=ScannedData(
        name="Snickers bar",
        calories=250, protein_g=4, carbs_g=33, fat_g=12,
        ingredients=["milk chocolate", "peanuts", "corn syrup", "sugar"],
        userProfile=UserProfile(language="English", goals=["Fat Loss"], activityLevel="Active"),
    ))
    state = asyncio.run(graph.ainvoke(
        {"messages": [SystemMessage(SYSTEM_PROMPT), HumanMessage(build_user_prompt(sample.data))]},
        {"recursion_limit": 14},
    ))
    for m in state["messages"]:
        print(type(m).__name__, ":", m.content, getattr(m, "tool_calls", ""))
    print("\nRESULT:", state["result"].model_dump_json(indent=2))
