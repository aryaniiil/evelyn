"""Headless Evelyn turns: python -m evelyn.cli "task"."""

from __future__ import annotations

import argparse
import asyncio

from .agent import AgentError, EvelynAgent


async def _run(args: argparse.Namespace) -> int:
    agent = EvelynAgent(workspace=args.workspace)
    try:
        if args.list_models:
            listing = await agent.model_list()
            for model in listing["models"]:
                mark = "ready" if model["available"] else "needs setup"
                print(f"{model['id']:<48} {model['provider_name']:<24} {mark}")
            return 0

        record = await agent.create_thread(args.model)
        result = await agent.run(record.id, args.prompt)
        print(result.get("final_response") or "")
        if result.get("error"):
            print(f"[error] {result['error']}")
            return 1
        return 0
    except AgentError as exc:
        print(f"[error] {exc}")
        return 1
    finally:
        await agent.close()


def main() -> None:
    parser = argparse.ArgumentParser(description="Run one Evelyn turn.")
    parser.add_argument("prompt", nargs="?", default="", help="Task to send to the agent")
    parser.add_argument("--workspace", default=".", help="Workspace directory")
    parser.add_argument("--model", default=None, help="Model id, e.g. codex/gpt-6.1-sol or anthropic/claude-sonnet-4-5")
    parser.add_argument("--list-models", action="store_true", help="Print configured models and exit")
    args = parser.parse_args()
    if not args.prompt and not args.list_models:
        parser.error("a prompt is required unless --list-models is used")
    raise SystemExit(asyncio.run(_run(args)))


if __name__ == "__main__":
    main()
