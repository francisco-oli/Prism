import asyncio
from collections import Counter
from typing import Optional

import httpx
from langchain_core.tools import tool

# Classic search: search.openfoodfacts.org (search-a-licious) stopped returning
# categories_tags in its hits, so every lookup came back empty
OFF_SEARCH_URL = "https://world.openfoodfacts.org/cgi/search.pl"
OFF_PRODUCT_SEARCH_URL = "https://world.openfoodfacts.org/api/v2/search"
OFF_TAXONOMY_URL = "https://world.openfoodfacts.org/api/v2/taxonomy"
# Open Food Facts asks API users to identify their app
OFF_HEADERS = {"User-Agent": "Prism/0.1"}

PRODUCT_SEARCH_TOOL = "search_products_in_category"


async def get_json(client: httpx.AsyncClient, url: str, params: dict, attempts: int = 3) -> dict:
    """GET with a short backoff on 429/503, which Open Food Facts search returns often."""
    for attempt in range(attempts):
        response = await client.get(url, params=params)
        if response.status_code in (429, 503) and attempt < attempts - 1:
            await asyncio.sleep(2 * (attempt + 1))
            continue
        response.raise_for_status()
        return response.json()


async def classify(client: httpx.AsyncClient, tag_lists: list[list[str]]) -> list[tuple[Optional[str], Optional[str]]]:
    """(category, subcategory) for each product's categories_tags, same rule as the app's
    barcode scan: the subcategory is the most specific known category, and the category is
    that subcategory's parent."""
    # The taxonomy API returns {} for tags that aren't real categories, and parents for the rest
    tags = sorted({tag for tag_list in tag_lists for tag in tag_list})
    taxonomy = {}
    for i in range(0, len(tags), 50):
        taxonomy.update(await get_json(client, OFF_TAXONOMY_URL, {
            "tagtype": "categories",
            "fields": "name,parents",
            "tags": ",".join(tags[i:i + 50]),
        }))

    result = []
    for tag_list in tag_lists:
        known = [tag for tag in tag_list if taxonomy.get(tag)]
        if not known:
            result.append((None, None))
            continue
        subcategory = known[-1]
        parents = taxonomy[subcategory].get("parents", [])
        broader = known[:-1]
        category = next((tag for tag in reversed(broader) if tag in parents), broader[-1] if broader else None)
        result.append((category, subcategory))
    return result


async def search_category_candidates(food_name: str, page_size: int = 50):
    """Search Open Food Facts for products matching food_name and count their categories.

    Returns (categories, subcategories), each a list of (tag, product_count) pairs, most
    common first.
    """
    # The classic search is slower than search.openfoodfacts.org, hence the longer timeout
    async with httpx.AsyncClient(headers=OFF_HEADERS, timeout=20) as client:
        search = await get_json(client, OFF_SEARCH_URL, {
            "search_terms": food_name,
            "search_simple": 1,
            "json": 1,
            "page_size": page_size,
            "fields": "categories_tags",
        })
        hits = [hit.get("categories_tags") or [] for hit in search.get("products", [])]
        classified = await classify(client, hits)

    categories, subcategories = Counter(), Counter()
    for category, subcategory in classified:
        if subcategory:
            subcategories[subcategory] += 1
        if category:
            categories[category] += 1
    return categories.most_common(), subcategories.most_common()


@tool
async def search_food_categories(food_name: str) -> dict:
    """Look up the Open Food Facts category and subcategory of a food by its name.

    Use this when the food's category or subcategory is missing or unclear. It searches
    similar products and returns the most common category tags (e.g. "en:sodas") and
    subcategory tags (e.g. "en:colas"), each with how many matching products had it.
    An empty result means no matching products were found.
    """
    try:
        categories, subcategories = await search_category_candidates(food_name)
    except (httpx.HTTPError, ValueError) as e:
        # Tell the model instead of failing the request, so it can fall back on its own knowledge
        return {"error": f"Open Food Facts lookup failed ({type(e).__name__}). Use your own knowledge."}
    # Only the top few: the long tail is noise and costs tokens
    return {
        "categories": [{"tag": tag, "products": n} for tag, n in categories[:5]],
        "subcategories": [{"tag": tag, "products": n} for tag, n in subcategories[:5]],
    }


def macros_per_100g(nutriments: dict) -> Optional[dict]:
    """Pull the macros out of an Open Food Facts nutriments dict, or None if any is missing."""
    values = {
        "calories": nutriments.get("energy-kcal_100g"),
        "protein_g": nutriments.get("proteins_100g"),
        "carbs_g": nutriments.get("carbohydrates_100g"),
        "sugar_g": nutriments.get("sugars_100g"),
        "fat_g": nutriments.get("fat_100g"),
    }
    if any(v is None for v in values.values()):
        return None
    return {k: round(float(v), 1) for k, v in values.items()}


# Successful product searches, by category tag. Products change rarely and OFF search is
# heavily rate-limited, so repeat requests for the same category skip it until a restart.
_product_cache: dict[str, list[dict]] = {}


async def fetch_products(category_tag: str) -> list[dict]:
    if category_tag in _product_cache:
        return _product_cache[category_tag]

    async with httpx.AsyncClient(headers=OFF_HEADERS, timeout=20) as client:
        search = await get_json(client, OFF_PRODUCT_SEARCH_URL, {
            "categories_tags": category_tag,
            "fields": "code,product_name,brands,nutriscore_grade,nutriments,categories_tags",
            "sort_by": "popularity_key",
            # Extra headroom: products without complete macros are dropped below
            "page_size": 40,
        })
        hits = [
            hit for hit in search.get("products", [])
            if hit.get("code") and hit.get("product_name") and macros_per_100g(hit.get("nutriments") or {})
        ]
        classified = await classify(client, [hit.get("categories_tags") or [] for hit in hits])

    products = []
    for hit, (category, subcategory) in zip(hits, classified):
        products.append({
            # Only used to tell which product the model picked; not sent to the app
            "barcode": hit["code"],
            "name": hit["product_name"],
            "brand": hit.get("brands") or None,
            # OFF uses "unknown" / "not-applicable" when there is no real grade
            "nutriscore": hit.get("nutriscore_grade") if hit.get("nutriscore_grade") in list("abcde") else None,
            # Fall back to the searched tag if the product's own tags aren't in the taxonomy
            "category": category,
            "subcategory": subcategory or category_tag,
            "macros": macros_per_100g(hit["nutriments"]),
        })
    _product_cache[category_tag] = products
    return products


@tool(PRODUCT_SEARCH_TOOL)
async def search_products_in_category(category_tag: str, max_results: int = 10) -> dict:
    """Find real products in an Open Food Facts category, with their macros per 100 g.

    category_tag is an Open Food Facts tag such as "en:colas" or "en:sodas": the food's
    known category/subcategory, or one returned by search_food_categories. Try the more
    specific subcategory first; if it has too few good options, try the broader category.
    Returns popular products in that category with barcode, name, brand, Nutri-Score grade
    (a = healthiest, e = least healthy), category, subcategory and macros per 100 g.
    """
    try:
        products = await fetch_products(category_tag)
    except (httpx.HTTPError, ValueError) as e:
        return {"error": f"Open Food Facts product search failed ({type(e).__name__}). Suggest foods from your own knowledge instead."}
    return {"category": category_tag, "products": products[:max_results]}


TOOLS = [search_food_categories, search_products_in_category]
