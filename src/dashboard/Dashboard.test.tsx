import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { applyRating, today } from "../progress/records";
import { loadProgress, saveProgress } from "../progress/store";
import Dashboard from "./Dashboard";

describe("Dashboard", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  test("shows solved count for the selected list", async () => {
    await saveProgress(
      { "two-sum": applyRating(undefined, "nailed", today()) },
      ["two-sum"],
    );
    render(<Dashboard />);

    expect(await screen.findByTestId("list_progress")).toHaveTextContent(
      "1 / 150 solved",
    );

    await userEvent.click(screen.getByTestId("tab_blind75"));
    expect(screen.getByTestId("list_progress")).toHaveTextContent(
      "1 / 75 solved",
    );
  });

  test("ticking a problem marks the row solved and saves it", async () => {
    render(<Dashboard />);

    await userEvent.click(await screen.findByTestId("solved_two-sum"));

    expect(screen.getByTestId("row_two-sum")).toHaveClass("solved");
    expect((await loadProgress())["two-sum"].solved).toBe(true);
  });

  test("adding a problem to the revisit queue lists it in the queue table", async () => {
    render(<Dashboard />);

    await userEvent.click(await screen.findByTestId("queue_two-sum"));

    const table = await screen.findByTestId("queue_table");
    expect(within(table).getByText("Two Sum")).toBeInTheDocument();
    expect((await loadProgress())["two-sum"].box).toBe(1);
  });

  test("reset queue keeps solved marks but empties the queue", async () => {
    window.confirm = vi.fn().mockReturnValue(true);
    await saveProgress(
      {
        "two-sum": applyRating(undefined, "shaky", today()),
        "lru-cache": applyRating(undefined, "missed", today()),
      },
      ["two-sum", "lru-cache"],
    );
    render(<Dashboard />);

    await userEvent.click(await screen.findByTestId("reset_queue"));

    const saved = await loadProgress();
    expect(saved["two-sum"]).toMatchObject({ solved: true, box: 0 });
    expect(saved["lru-cache"]).toBeUndefined();
  });

  test("reset list progress clears solved marks but keeps the schedule", async () => {
    window.confirm = vi.fn().mockReturnValue(true);
    await saveProgress(
      {
        "two-sum": applyRating(undefined, "nailed", today()),
        "valid-anagram": applyRating(undefined, "shaky", today()),
      },
      ["two-sum", "valid-anagram"],
    );
    render(<Dashboard />);

    await userEvent.click(await screen.findByTestId("reset_list"));

    const saved = await loadProgress();
    expect(saved["two-sum"]).toBeUndefined();
    expect(saved["valid-anagram"]).toMatchObject({ solved: false, box: 1 });
  });

  test("declining the confirmation changes nothing", async () => {
    window.confirm = vi.fn().mockReturnValue(false);
    await saveProgress(
      { "two-sum": applyRating(undefined, "nailed", today()) },
      ["two-sum"],
    );
    render(<Dashboard />);

    await userEvent.click(await screen.findByTestId("reset_list"));

    expect((await loadProgress())["two-sum"].solved).toBe(true);
  });

  test("creates a custom list from pasted urls and shows its progress", async () => {
    render(<Dashboard />);

    await userEvent.click(await screen.findByTestId("new_list_button"));
    await userEvent.type(screen.getByTestId("list_name"), "My list");
    await userEvent.type(
      screen.getByTestId("list_input"),
      "https://leetcode.com/problems/two-sum/{enter}lru-cache{enter}Not A Slug",
    );
    expect(screen.getByTestId("list_preview")).toHaveTextContent(
      "2 problems found, 1 skipped",
    );

    await userEvent.click(screen.getByTestId("create_list_button"));

    expect(await screen.findByTestId("list_progress")).toHaveTextContent(
      "0 / 2 solved",
    );
    expect(screen.getByTestId("row_lru-cache")).toBeInTheDocument();
  });

  test("edits a custom list name and problems with live diff preview", async () => {
    render(<Dashboard />);

    expect(screen.queryByTestId("edit_list_button")).not.toBeInTheDocument();

    await userEvent.click(await screen.findByTestId("new_list_button"));
    await userEvent.type(screen.getByTestId("list_name"), "Axon");
    await userEvent.type(
      screen.getByTestId("list_input"),
      "two-sum{enter}lru-cache",
    );
    await userEvent.click(screen.getByTestId("create_list_button"));

    await userEvent.click(await screen.findByTestId("edit_list_button"));
    const nameInput = screen.getByTestId("edit_list_name");
    const slugsInput = screen.getByTestId("edit_list_input");
    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, "Axon Onsite");
    await userEvent.clear(slugsInput);
    await userEvent.type(
      slugsInput,
      "two-sum{enter}valid-palindrome{enter}min-stack",
    );

    expect(screen.getByTestId("edit_list_preview")).toHaveTextContent(
      "3 problems (+2 added, 1 removed)",
    );

    await userEvent.click(screen.getByTestId("edit_list_save"));

    expect(screen.queryByTestId("edit_list_modal")).not.toBeInTheDocument();
    expect(await screen.findByTestId("list_progress")).toHaveTextContent(
      "0 / 3 solved",
    );
    expect(screen.getByTestId("row_min-stack")).toBeInTheDocument();
    expect(screen.queryByTestId("row_lru-cache")).not.toBeInTheDocument();

    await userEvent.click(screen.getByTestId("edit_list_button"));
    await userEvent.type(screen.getByTestId("edit_list_name"), " Draft");
    await userEvent.click(screen.getByTestId("edit_list_delete"));
    expect(screen.getByTestId("delete_list_modal")).toBeInTheDocument();

    await userEvent.click(screen.getByTestId("delete_cancel"));
    expect(screen.queryByTestId("delete_list_modal")).not.toBeInTheDocument();
    expect(screen.getByTestId("edit_list_modal")).toBeInTheDocument();
    expect(screen.getByTestId("edit_list_name")).toHaveValue(
      "Axon Onsite Draft",
    );
  });

  test("deleting a custom list keeps problem progress", async () => {
    await saveProgress(
      { "two-sum": applyRating(undefined, "nailed", today()) },
      ["two-sum"],
    );
    render(<Dashboard />);

    await userEvent.click(await screen.findByTestId("new_list_button"));
    await userEvent.type(screen.getByTestId("list_name"), "Temp");
    await userEvent.type(screen.getByTestId("list_input"), "two-sum");
    await userEvent.click(screen.getByTestId("create_list_button"));
    await userEvent.click(await screen.findByTestId("delete_list"));
    await userEvent.click(await screen.findByTestId("delete_confirm"));

    expect(await screen.findByTestId("list_progress")).toHaveTextContent(
      "/ 150 solved",
    );
    expect((await loadProgress())["two-sum"].solved).toBe(true);
  });

  test("deleting a custom list can clear queue only for problems unique to that list", async () => {
    await saveProgress(
      {
        "two-sum": applyRating(undefined, "missed", today()),
        "custom-only-problem": applyRating(undefined, "missed", today()),
      },
      ["two-sum", "custom-only-problem"],
    );
    render(<Dashboard />);

    await userEvent.click(await screen.findByTestId("new_list_button"));
    await userEvent.type(screen.getByTestId("list_name"), "Axon");
    await userEvent.type(
      screen.getByTestId("list_input"),
      "two-sum{enter}custom-only-problem",
    );
    await userEvent.click(screen.getByTestId("create_list_button"));
    await userEvent.click(await screen.findByTestId("delete_list"));

    expect(await screen.findByTestId("delete_modal_summary")).toHaveTextContent(
      "1 problem is only in Axon (1 shared with other lists will be kept).",
    );
    await userEvent.click(screen.getByTestId("delete_clear_queue"));
    await userEvent.click(screen.getByTestId("delete_confirm"));

    const saved = await loadProgress();
    expect(saved["two-sum"].box).toBe(1);
    expect(saved["custom-only-problem"]).toBeUndefined();
  });

  test("toggling active recall off disables queue actions and dims revisit section", async () => {
    render(<Dashboard />);

    await userEvent.click(await screen.findByTestId("settings_button"));
    await userEvent.click(screen.getByTestId("active_recall_toggle"));
    await userEvent.click(screen.getByTestId("settings_close"));

    expect(screen.queryByTestId("settings_card")).not.toBeInTheDocument();
    expect(screen.getByTestId("revisit_section")).toHaveClass(
      "dash-card-disabled",
    );
    expect(screen.getByTestId("recall_paused_notice")).toBeInTheDocument();
    expect(screen.getByTestId("queue_two-sum")).toBeDisabled();
  });

  test("switching review schedule preset updates progress indicator in revisit queue", async () => {
    await saveProgress(
      { "two-sum": applyRating(undefined, "missed", today()) },
      ["two-sum"],
    );
    render(<Dashboard />);

    const table = await screen.findByTestId("queue_table");
    expect(within(table).getByText("1 / 4")).toBeInTheDocument();

    await userEvent.click(screen.getByTestId("settings_button"));
    await userEvent.click(screen.getByTestId("preset_cram"));
    expect(screen.getByTestId("schedule_summary")).toHaveTextContent(
      "3 review stages to clear from the queue",
    );
    expect(within(table).getByText("1 / 3")).toBeInTheDocument();

    await userEvent.click(screen.getByTestId("add_interval"));
    expect(within(table).getByText("1 / 4")).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");
    expect(screen.queryByTestId("settings_card")).not.toBeInTheDocument();
  });

  test("reset all progress clears solved marks and queue across all lists", async () => {
    window.confirm = vi.fn().mockReturnValue(true);
    await saveProgress(
      {
        "two-sum": applyRating(undefined, "nailed", today()),
        "custom-only-problem": applyRating(undefined, "missed", today()),
      },
      ["two-sum", "custom-only-problem"],
    );
    render(<Dashboard />);

    await userEvent.click(await screen.findByTestId("reset_all"));

    expect(await loadProgress()).toEqual({});
  });

  test("opens on the saved list and saves the list you switch to", async () => {
    localStorage.setItem("ld:sync:activeList", JSON.stringify("blind75"));
    render(<Dashboard />);

    expect(await screen.findByTestId("list_progress")).toHaveTextContent(
      "/ 75 solved",
    );

    await userEvent.click(screen.getByTestId("tab_grind169"));

    expect(localStorage.getItem("ld:sync:activeList")).toBe('"grind169"');
  });

  test("theme toggle switches the dashboard to dark and saves it", async () => {
    render(<Dashboard />);

    await userEvent.click(await screen.findByTestId("theme_toggle"));

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("theme")).toBe("dark");
  });

  test("settings theme picker selects paired palettes and sun/moon flips light and dark within the palette", async () => {
    render(<Dashboard />);

    await userEvent.click(await screen.findByTestId("settings_button"));
    await userEvent.click(screen.getByTestId("palette_matcha"));
    expect(document.documentElement.dataset.theme).toBe("matcha");

    await userEvent.click(screen.getByTestId("mode_dark"));
    expect(document.documentElement.dataset.theme).toBe("matcha-dark");

    await userEvent.click(screen.getByTestId("palette_redshift"));
    expect(document.documentElement.dataset.theme).toBe("redshift");

    await userEvent.click(screen.getByTestId("settings_close"));
    await userEvent.click(screen.getByTestId("theme_toggle"));
    expect(document.documentElement.dataset.theme).toBe("redshift-light");

    await userEvent.click(screen.getByTestId("theme_toggle"));
    expect(document.documentElement.dataset.theme).toBe("redshift");
  });

  test("header shows the current streak and the best", async () => {
    const day = today();
    localStorage.setItem(
      "ld:sync:streak",
      JSON.stringify({ current: 3, best: 7, last: day }),
    );
    render(<Dashboard />);

    expect(
      await screen.findByText(/3 day streak \(best 7\)/),
    ).toBeInTheDocument();
  });

  test("sync solved from LeetCode marks list problems solved and upserts max last-attempt day without altering revisit queue", async () => {
    const now = today();
    await saveProgress(
      {
        "two-sum": { solved: false, box: 2, last: now - 3, due: now + 2 },
        "contains-duplicate": { solved: true, box: 0, last: now - 1, due: 0 },
      },
      ["two-sum", "contains-duplicate"],
    );
    vi.stubGlobal("chrome", {
      runtime: {
        sendMessage: vi.fn().mockResolvedValue({
          ok: true,
          signedIn: true,
          username: "fokude",
          solvedSlugs: ["two-sum", "valid-anagram", "not-in-any-list"],
          lastAttempted: {
            "two-sum": now - 1, // newer than stored now - 3 -> upsert
            "contains-duplicate": now - 10, // older than stored now - 1 -> keep now - 1
            "valid-anagram": now - 5,
            "not-in-any-list": now,
          },
        }),
      },
    });

    render(<Dashboard />);
    await userEvent.click(await screen.findByTestId("settings_button"));
    await userEvent.click(screen.getByTestId("sync_leetcode_button"));

    expect(await screen.findByTestId("sync_status")).toHaveTextContent(
      "Synced 2 newly solved problems for @fokude (2 total across your lists).",
    );

    const saved = await loadProgress();
    expect(saved["two-sum"]).toEqual({
      solved: true,
      box: 2,
      last: now - 1,
      due: now + 2,
    });
    expect(saved["contains-duplicate"]).toEqual({
      solved: true,
      box: 0,
      last: now - 1,
      due: 0,
    });
    expect(saved["valid-anagram"]).toEqual({
      solved: true,
      box: 0,
      last: now - 5,
      due: 0,
    });
    expect(saved["not-in-any-list"]).toBeUndefined();

    vi.unstubAllGlobals();
  });

  test("difficulty filter is off by default and filters dashboard rows when enabled", async () => {
    render(<Dashboard />);
    await screen.findByTestId("list_progress");
    expect(screen.queryByTestId("difficulty_select")).not.toBeInTheDocument();
    expect(screen.queryByTestId("diff_two-sum")).not.toBeInTheDocument();

    await userEvent.click(screen.getByTestId("settings_button"));
    await userEvent.click(screen.getByTestId("difficulty_filter_toggle"));
    await userEvent.click(screen.getByTestId("settings_close"));

    expect(screen.getByTestId("difficulty_select")).toBeInTheDocument();
    expect(screen.getByTestId("diff_two-sum")).toHaveTextContent("Easy");

    await userEvent.selectOptions(
      screen.getByTestId("difficulty_select"),
      "hard",
    );
    expect(screen.queryByTestId("row_two-sum")).not.toBeInTheDocument();
    expect(screen.getByTestId("row_trapping-rain-water")).toBeInTheDocument();
  });

  test("personal notes are off by default, can be edited inline, and stay click-to-reveal in revisit queue", async () => {
    await saveProgress(
      { "two-sum": applyRating(undefined, "shaky", today()) },
      ["two-sum"],
    );
    render(<Dashboard />);
    await screen.findByTestId("list_progress");
    expect(screen.queryByTestId("note_toggle_two-sum")).not.toBeInTheDocument();

    await userEvent.click(screen.getByTestId("settings_button"));
    await userEvent.click(screen.getByTestId("personal_notes_toggle"));
    await userEvent.click(screen.getByTestId("settings_close"));

    await userEvent.click(screen.getByTestId("note_toggle_two-sum"));
    await userEvent.type(
      screen.getByTestId("note_input_two-sum"),
      "store complement index",
    );
    await userEvent.click(screen.getByTestId("note_save_two-sum"));

    expect(screen.queryByTestId("queue_note_two-sum")).not.toBeInTheDocument();
    await userEvent.click(screen.getByTestId("queue_hint_two-sum"));
    expect(screen.getByTestId("queue_note_two-sum")).toHaveTextContent(
      "store complement index",
    );
  });
});
