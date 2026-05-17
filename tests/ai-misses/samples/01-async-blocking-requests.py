"""
AI miss #01 — Blocking sync HTTP inside async coroutine.

Symptom: Event loop stalls under concurrency; looks fine in review because
'async def' and 'await' appear elsewhere, but requests.get is synchronous.

Fix: aiohttp/httpx async client, or asyncio.to_thread() for sync calls.
"""
import asyncio
import requests

async def fetch_api_data(url_list):
    results = []
    for url in url_list:
        response = requests.get(url)  # BUG: PY1 blocks the event loop
        results.append(response.json())
    return results

async def main():
    urls = [f"https://api.example.com/data/{i}" for i in range(100)]
    data = await fetch_api_data(urls)
    print(f"Fetched {len(data)} items.")

asyncio.run(main())
