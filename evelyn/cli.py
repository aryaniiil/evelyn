"""Headless one-shot Evelyn turns: python -m evelyn.cli 'task'."""

from __future__ import annotations

import argparse

from openai_codex import Codex, Sandbox


def main() -> None:
    parser = argparse.ArgumentParser(description="Run one Evelyn turn with the Codex SDK.")
    parser.add_argument("prompt", help="Task to send to the agent")
    parser.add_argument("--workspace", default=".", help="Workspace directory")
    parser.add_argument("--model", default=None, help="Optional model override")
    args = parser.parse_args()

    with Codex() as codex:
        kwargs = {"cwd": args.workspace, "sandbox": Sandbox.workspace_write}
        if args.model:
            kwargs["model"] = args.model
        thread = codex.thread_start(**kwargs)
        result = thread.run(args.prompt)
        print(result.final_response or "")


if __name__ == "__main__":
    main()
