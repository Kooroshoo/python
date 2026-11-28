# Python Interview Prep in 7 Days

One focused topic per day, chosen for **minimum effort and maximum return**. Together these cover the material that shows up in roughly 85% of practical Python interviews: live coding, debugging someone else's code, and talking through a design.

<div id="day-cards" class="day-cards"></div>

## The plan

| Day | Topic | Why it pays off | Exercises |
|---|---|---|---|
| [1](#/day-1) | Data structures | Choosing the right container is half of every coding question | Quiz · 6 live-coding tasks |
| [2](#/day-2) | OOP | Almost every take-home and pairing task is built from classes | Quiz · 4 live-coding tasks · 1 bug hunt |
| [3](#/day-3) | Design patterns | "How would you make this extensible?" is the standard follow-up | Quiz · 5 live-coding tasks |
| [4](#/day-4) | Build a system | Combines days 1–3 into the kind of system you'll be asked to build | 5 guided steps · 1 timed build · 1 extension |
| [5](#/day-5) | Bugs & code review | Most interview codebases are seeded with these exact bugs | Quiz · 2 bug hunts · 1 code review |
| [6](#/day-6) | Pythonic code & testing | Quick-fire questions plus the idioms that make code look senior | Quiz · 4 live-coding tasks |
| [7](#/day-7) | Mock interview | Timed practice under real conditions | 2 × 60-minute mocks |

## How each day works

1. **Skim the topic table** at the top. It tells you what matters and what to skip.
2. **Read each topic, then run the examples.** Every code block has a **Run** button. Click into any code to edit it.
3. **Mark each topic as covered** with the pill under its heading once you can explain it without looking.
4. **Do the exercises at the end.** There are three kinds:
   - **Quiz**: multiple choice with an explanation for every answer.
   - **Live coding**: write the code yourself, then press **Check** to run hidden tests.
   - **Bug hunt / code review**: fix broken code until every check passes.
5. **Check your progress** in the sidebar. Your code, answers and progress are saved in this browser.

> **The rule that matters most:** type the code yourself and talk out loud while you do it. Interviewers score your reasoning as much as your result.

## Interview-day habits (practise them every day)

- **Clarify first.** Restate the problem and ask about edge cases: empty input, ties, duplicates, invalid values.
- **Start simple, then improve.** A correct O(n²) solution beats an unfinished O(n) one. Say what you'd optimise.
- **Run early, run often.** Small steps, run after each change.
- **Name things well.** `pending_tasks` beats `lst2`.
- **Finish with a summary:** what you did, the trade-offs, and what you'd do with more time.

## Running locally

Python runs in your browser using [Pyodide](https://pyodide.org). The first **Run** downloads about 10 MB, then it's instant. To serve the site locally:

```bash
python -m http.server 8000
# then open http://localhost:8000
```

<p><button id="reset-progress" class="danger-btn" type="button">Reset all progress</button></p>
