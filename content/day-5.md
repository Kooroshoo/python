# Common bugs and code review

Many interviews hand you code that "mostly works" and ask you to review or fix it. The same bugs come up again and again, because interviewers plant them on purpose. If you can spot them **in seconds** and fix them **in priority order** while explaining yourself, you'll stand out.

## Today at a glance

| # | Bug | Symptom | Fix |
|---|---|---|---|
| 1 | Mutable default `def f(x, items=[])` | Data leaks between calls/objects | `items=None`, then `items = [] if items is None else items` |
| 2 | Mutable class attribute `tasks = []` | All instances share one list | Create it in `__init__` |
| 3 | Aliasing `[[0] * 3] * 3`, `b = a` | Changing one row changes all | List comprehension; `copy.deepcopy` |
| 4 | Changing a list/dict while looping over it | Skipped items / `RuntimeError` | Build a new collection, or loop over a copy |
| 5 | `result = items.sort()` | `result` is `None` | `sorted(items)` |
| 6 | Not handling a `None` return | `AttributeError: 'NoneType'...` | Check `if x is None` |
| 7 | Wrong starting value `best = 0` | Minimum never found | `math.inf` or `min(..., default=None)` |
| 8 | Off-by-one `range(len(x) - 1)` | Last item skipped | `for item in x`, `zip`, `enumerate` |
| 9 | Float equality `a == 0.3` | Comparison unexpectedly False | `math.isclose(a, b, abs_tol=1e-9)` |
| 10 | Division on empty input | `ZeroDivisionError` | Guard: `if not xs: return 0.0` |
| 11 | Bare `except: pass` | Real errors silently disappear | Catch specific exceptions; let others raise |
| 12 | Forgotten state update | Robot stuck "busy" forever | Every state change has an undo path |
| 13 | `is` instead of `==` | Works sometimes, fails sometimes | `is` only for `None`, `True`, `False`, enums |
| 14 | Late binding `lambda: i` in a loop | Every function uses the last `i` | Default arg `lambda i=i: i` |
| 15 | Wrong sort direction / formula | Plausible but wrong results | Re-read the spec; test one known case |

## The bugs, grouped

### Shared mutable state

Bugs 1–3. Default arguments are evaluated **once**, when the function is defined, so the same list is reused by every call. Class attributes are shared by all instances. `*` on a list of lists copies **references**, not rows.

```python
def add(item, items=[]):          # bug
    items.append(item)
    return items

print(add(1), add(2))             # [1, 2] [1, 2], the same list

def add_fixed(item, items=None):
    items = [] if items is None else items
    items.append(item)
    return items

print(add_fixed(1), add_fixed(2)) # [1] [2]

grid = [[0] * 3] * 2              # bug: 2 references to one row
grid[0][0] = 1
print(grid)                       # [[1, 0, 0], [1, 0, 0]]
grid = [[0] * 3 for _ in range(2)]
grid[0][0] = 1
print(grid)                       # [[1, 0, 0], [0, 0, 0]]
```

`list.copy()` and `dict.copy()` are **shallow**: nested lists are still shared. Use `copy.deepcopy` when you need an independent copy of nested data.

### Modifying a collection while iterating

Removing from a list while looping over it skips the element after each removal. Changing a dict's size while looping raises `RuntimeError`.

```python
tasks = [{"id": 1, "done": True}, {"id": 2, "done": True}, {"id": 3, "done": False}]

for t in tasks:
    if t["done"]:
        tasks.remove(t)           # bug: skips task 2
print([t["id"] for t in tasks])   # [2, 3]

tasks = [{"id": 1, "done": True}, {"id": 2, "done": True}, {"id": 3, "done": False}]
tasks = [t for t in tasks if not t["done"]]   # fix: build a new list
print([t["id"] for t in tasks])   # [3]

status = {"R1": "offline", "R2": "ok"}
for rid in list(status):          # fix for dicts: iterate over a copy of the keys
    if status[rid] == "offline":
        del status[rid]
print(status)
```

### None returns and in-place methods

In-place methods (`list.sort`, `list.append`, `random.shuffle`, `dict.update`) return `None`. Search functions often return `None` when nothing matches, and the caller has to handle it.

```python
def find_task(tasks, status):
    for t in tasks:
        if t["status"] == status:
            return t
    # implicit: return None

tasks = [{"id": 1, "status": "done"}]
task = find_task(tasks, "pending")
if task is None:                     # without this: TypeError on task["status"]
    print("nothing pending")

ordered = sorted([3, 1, 2])          # not: ordered = [3, 1, 2].sort()
print(ordered)
```

### Wrong starting values and off-by-one

If you search for a minimum starting from `best = 0`, nothing positive is ever smaller, so the result stays `None`. `range(len(x) - 1)` silently drops the last item. Python's built-ins avoid both problems.

```python
import math

distances = {"R1": 7.5, "R2": 3.2, "R3": 9.1}

best, best_d = None, 0                 # bug
for rid, d in distances.items():
    if d < best_d:
        best, best_d = rid, d
print(best)                            # None

best, best_d = None, math.inf          # fix
for rid, d in distances.items():
    if d < best_d:
        best, best_d = rid, d
print(best)                            # R2

print(min(distances, key=distances.get))   # most Pythonic: R2

speeds = [2, 4, 6]
print(sum(speeds[i] for i in range(len(speeds) - 1)))   # 6, last item missing
```

### Floats, division and empty input

Floats are approximations, so compare them with a tolerance. Guard every division whose denominator can be zero, especially `len(xs)` on empty input.

```python
import math

print(0.1 + 0.2 == 0.3)                       # False
print(math.isclose(0.1 + 0.2, 0.3))           # True
print(math.isclose(1e-12, 0, abs_tol=1e-9))   # near zero needs abs_tol

def average(xs):
    if not xs:
        return 0.0
    return sum(xs) / len(xs)

print(average([]), average([2, 4]))
print(7 / 2, 7 // 2, -7 // 2)                  # 3.5 3 -4 (floor division rounds down)
```

### Swallowed exceptions

A bare `except:` (or `except Exception: pass`) hides typos, `KeyError`s and real failures. Catch only the exceptions you expect and can handle. Let everything else crash loudly.

```python
def parse_speed(text):
    try:
        return float(text)
    except ValueError:            # specific and expected
        return None

print(parse_speed("2.5"), parse_speed("fast"))

# Bad: the typo `robt` is hidden forever
def bad(robot):
    try:
        return robt.speed
    except:
        pass

print(bad(object()))              # None, and no one knows why
```

### Forgotten state updates

Every "start" needs a matching "stop". If `assign()` sets `busy = True`, then `complete()` must set it back **and** remove the assignment record. When reviewing, trace each piece of state: *where is it set, and where is it cleared?*

```python
robot = {"id": "R1", "busy": False}
assignments = {}

def assign(robot, task_id):
    robot["busy"] = True
    assignments[robot["id"]] = task_id

def complete(robot):
    assignments.pop(robot["id"])     # clear the record...
    robot["busy"] = False            # ...and the flag

assign(robot, "T1")
complete(robot)
print(robot, assignments)
```

### Identity and late binding

`is` checks **identity** (same object), and `==` checks **value**. Small ints and some strings are cached, so `is` sometimes works by accident. Lambdas created in a loop look up the loop variable **when called**, not when created.

```python
status = "".join(["id", "le"])
print(status == "idle", status is "idle")    # True False

checks = [lambda x: x > limit for limit in (10, 20, 30)]
print([c(15) for c in checks])               # [False, False, False], all use 30

checks = [lambda x, limit=limit: x > limit for limit in (10, 20, 30)]
print([c(15) for c in checks])               # [True, False, False]
```

## Code review process

### Seven steps, every time

1. **Read everything first.** Don't touch the code yet. Say what it's supposed to do.
2. **Run it** with a simple example.
3. **List the issues** out loud.
4. **Prioritise:** crashes → wrong results → latent bugs → readability → performance.
5. **Fix one at a time.** Run after each change.
6. **Add a quick test** for each fix.
7. **Summarise** what you changed and what you'd do with more time.

### Prioritise by impact

| Priority | Category | Example |
|---|---|---|
| 1 | **Crashes** | `None` not handled, division by zero, `KeyError` |
| 2 | **Wrong results** | Sort direction, wrong formula, off-by-one |
| 3 | **Latent bugs** | Mutable defaults, shared state, swallowed exceptions |
| 4 | **Readability** | Names, magic numbers, duplicated logic |
| 5 | **Performance** | O(n²) loops, repeated sorting |

Mention every category, but **fix** in this order. An interviewer would rather see three crashes fixed than one variable renamed.

### Useful phrases

- "Before I change anything, let me make sure I understand what this does."
- "This one would crash in production, so I'll fix it first."
- "This works, but it's O(n²). Fine for now; I'd note it as a follow-up."
- "Let me run it to confirm the fix didn't break anything."
- "I'm assuming higher priority means more urgent. Is that right?"

## Exercises

```quiz
? What does this print?
~~~
def add(item, items=[]):
    items.append(item)
    return items

add("a")
print(add("b"))
~~~
- `['b']`
* `['a', 'b']`
- `['b', 'a']`
- `TypeError`
> The default list is created once and reused by every call.

? What does this print?
~~~
nums = [1, 2, 2, 3]
for n in nums:
    if n == 2:
        nums.remove(n)
print(nums)
~~~
- `[1, 3]`
* `[1, 2, 3]`
- `RuntimeError`
- `[1, 2, 2, 3]`
> After removing the first `2`, the list shifts left and the loop skips the second `2`.

? What does this print?
~~~
funcs = [lambda: i for i in range(3)]
print([f() for f in funcs])
~~~
- `[0, 1, 2]`
* `[2, 2, 2]`
- `[0, 0, 0]`
- `NameError`
> Late binding: each lambda looks up `i` when it's called, after the loop has finished.

? Code to find the closest robot starts with `best_distance = 0` and updates when `d < best_distance`. What happens?
- It finds the closest robot
- It finds the farthest robot
* It never updates, so the result stays `None`
- It raises `ValueError`
> No real distance is below 0. Start from `math.inf`, or use `min(..., key=...)`.

? You've found three issues: a crash on empty input, an O(n²) loop, and a poorly named variable. What do you fix first?
* The crash on empty input
- The O(n²) loop
- The variable name
- Whichever is quickest
> Crashes, then wrong results, then latent bugs, then readability, then performance.

? Why is `except: pass` dangerous?
- It's slower than `except Exception`
- It isn't valid Python 3
* It hides every error, including typos and bugs you need to know about
- It re-raises the exception twice
> Catch only the exceptions you expect and can handle.

? What does this print?
~~~
grid = [[0] * 2] * 2
grid[0][0] = 9
print(grid)
~~~
- `[[9, 0], [0, 0]]`
* `[[9, 0], [9, 0]]`
- `[[9, 9], [0, 0]]`
- `TypeError`
> Both rows are the same list object. Use `[[0] * 2 for _ in range(2)]`.

? When is `is` the right comparison?
- Comparing two strings
- Comparing two numbers
* Comparing with singletons like `None` (and enum members)
- Always; it's faster than `==`
> `is` compares identity, so use it for singletons. Use `==` for values.
```

```exercise
title: Bug hunt · TaskManager
kind: fix
time: 30 min
@@ prompt
**Spec:** higher priority = more urgent. `assign()` gives each **idle** robot the most urgent pending task (ties: first added). `complete(robot_id)` removes that robot's task, deletes the assignment, and frees the robot. `distance` is straight-line (Euclidean). `closest_robot(location)` returns the nearest robot, or `None` if there are none.

Robots are dicts: `{"id": "R1", "busy": False, "pos": (0, 0)}`. Read, run, list the bugs in priority order, then fix them.
@@ starter
class TaskManager:
    def __init__(self, robots=[]):
        self.robots = robots
        self.tasks = []
        self.assignments = {}

    def add_task(self, task_id, priority, location):
        self.tasks.append({"id": task_id, "priority": priority,
                           "location": location, "status": "pending"})

    def next_task(self):
        self.tasks.sort(key=lambda t: t["priority"])
        for t in self.tasks:
            if t["status"] == "pending":
                return t

    def assign(self):
        for robot in self.robots:
            if robot["busy"] == False:
                task = self.next_task()
                task["status"] = "assigned"
                robot["busy"] = True
                self.assignments[robot["id"]] = task["id"]

    def complete(self, robot_id):
        task_id = self.assignments[robot_id]
        for t in self.tasks:
            if t["id"] == task_id:
                self.tasks.remove(t)

    def distance(self, a, b):
        return (a[0] - b[0]) + (a[1] - b[1])

    def closest_robot(self, location):
        best = None
        best_d = 0
        for r in self.robots:
            d = self.distance(r["pos"], location)
            if d < best_d:
                best, best_d = r, d
        return best


tm = TaskManager([{"id": "R1", "busy": False, "pos": (0, 0)}])
tm.add_task("T1", 1, (2, 2))
tm.add_task("T2", 5, (3, 3))
tm.assign()
print(tm.assignments)   # expected {'R1': 'T2'}
@@ tests
def robot(rid, busy=False, pos=(0, 0)):
    return {"id": rid, "busy": busy, "pos": pos}

def test_managers_do_not_share_robots():
    a = TaskManager()
    a.robots.append(robot("R1"))
    assert TaskManager().robots == []

def test_most_urgent_task_first():
    tm = TaskManager([robot("R1")])
    tm.add_task("T1", 1, (0, 0))
    tm.add_task("T2", 5, (0, 0))
    tm.assign()
    assert tm.assignments == {"R1": "T2"}

def test_equal_priority_first_added_wins():
    tm = TaskManager([robot("R1")])
    tm.add_task("A", 3, (0, 0))
    tm.add_task("B", 3, (0, 0))
    tm.assign()
    assert tm.assignments == {"R1": "A"}

def test_more_robots_than_tasks_does_not_crash():
    tm = TaskManager([robot("R1"), robot("R2")])
    tm.add_task("T1", 1, (0, 0))
    tm.assign()
    assert tm.assignments == {"R1": "T1"}

def test_busy_robots_are_skipped():
    tm = TaskManager([robot("R1", busy=True), robot("R2")])
    tm.add_task("T1", 1, (0, 0))
    tm.assign()
    assert tm.assignments == {"R2": "T1"}

def test_complete_frees_robot_and_cleans_up():
    tm = TaskManager([robot("R1")])
    tm.add_task("T1", 1, (0, 0))
    tm.add_task("T2", 2, (0, 0))
    tm.assign()
    tm.complete("R1")
    assert tm.robots[0]["busy"] is False
    assert "R1" not in tm.assignments
    assert [t["id"] for t in tm.tasks] == ["T1"]

def test_robot_can_take_next_task_after_complete():
    tm = TaskManager([robot("R1")])
    tm.add_task("T1", 1, (0, 0))
    tm.add_task("T2", 2, (0, 0))
    tm.assign()
    tm.complete("R1")
    tm.assign()
    assert tm.assignments == {"R1": "T1"}

def test_distance_is_euclidean():
    tm = TaskManager()
    assert tm.distance((0, 0), (3, 4)) == 5
    assert tm.distance((3, 4), (0, 0)) == 5

def test_closest_robot():
    tm = TaskManager([robot("far", pos=(10, 10)), robot("near", pos=(1, 1))])
    assert tm.closest_robot((0, 0))["id"] == "near"

def test_closest_robot_none_when_empty():
    assert TaskManager().closest_robot((0, 0)) is None
@@ solution
import math


class TaskManager:
    def __init__(self, robots=None):
        self.robots = robots if robots is not None else []   # no shared default
        self.tasks = []
        self.assignments = {}

    def add_task(self, task_id, priority, location):
        self.tasks.append({"id": task_id, "priority": priority,
                           "location": location, "status": "pending"})

    def next_task(self):
        pending = [t for t in self.tasks if t["status"] == "pending"]
        return max(pending, key=lambda t: t["priority"], default=None)   # highest; first on ties

    def assign(self):
        for robot in self.robots:
            if robot["busy"]:
                continue
            task = self.next_task()
            if task is None:                       # no more work
                break
            task["status"] = "assigned"
            robot["busy"] = True
            self.assignments[robot["id"]] = task["id"]

    def complete(self, robot_id):
        task_id = self.assignments.pop(robot_id)                     # clean up the record
        self.tasks = [t for t in self.tasks if t["id"] != task_id]   # no remove-while-iterating
        for robot in self.robots:
            if robot["id"] == robot_id:
                robot["busy"] = False                                # free the robot

    def distance(self, a, b):
        return math.dist(a, b)

    def closest_robot(self, location):
        return min(self.robots, key=lambda r: self.distance(r["pos"], location), default=None)


tm = TaskManager([{"id": "R1", "busy": False, "pos": (0, 0)}])
tm.add_task("T1", 1, (2, 2))
tm.add_task("T2", 5, (3, 3))
tm.assign()
print(tm.assignments)
@@ notes
**Bugs in priority order:** (1) crash: `next_task()` returns `None` when robots outnumber tasks; (2) wrong result: sort is ascending, so the *least* urgent task wins; (3) wrong result: `distance` isn't Euclidean (and can go negative); (4) wrong result: `best_d = 0`, so `closest_robot` always returns `None`; (5) state: `complete` never frees the robot or deletes the assignment; (6) latent: `remove` while iterating; (7) latent: mutable default `robots=[]`; (8) style: `== False` → `not robot["busy"]`.
```

```exercise
title: Code review · robot utilities
kind: review
time: 20 min
@@ prompt
A teammate wrote these helpers. Review them **out loud first** (what's wrong, how bad, in what order), then fix them. Intended behaviour:

- `average_speed(distances, times)`: the mean of `distances[i] / times[i]` over **all** segments; `0.0` for empty input.
- `needs_charge(battery, threshold=0.2)`: `battery` is a percentage (0–100); `True` when below `threshold` × 100.
- `log_event(event, history=None)`: append and return the history; calls without `history` start fresh.
- `has_arrived(pos, target)`: `True` when every coordinate is within `1e-6`.
- `robots_in_zone(robots, zone)`: zone is `(x1, y1, x2, y2)`, inclusive. Objects without `x`/`y` must **raise** `AttributeError`, not be silently skipped.
@@ starter
import math

def average_speed(distances, times):
    total = 0
    for i in range(len(distances) - 1):
        total += distances[i] / times[i]
    return total / len(distances)

def needs_charge(battery, threshold=0.2):
    return battery < threshold * 100 if battery > 1 else battery < threshold

def log_event(event, history=[]):
    history.append(event)
    return history

def has_arrived(pos, target):
    return pos == target

def robots_in_zone(robots, zone):
    result = []
    for r in robots:
        try:
            if zone[0] <= r.x <= zone[2] and zone[1] <= r.y <= zone[3]:
                result.append(r)
        except:
            pass
    return result
@@ tests
class R:
    def __init__(self, x, y):
        self.x, self.y = x, y

def test_average_speed_uses_every_segment():
    assert average_speed([10, 20, 30], [1, 2, 3]) == 10.0
    assert average_speed([6, 30], [2, 3]) == 6.5

def test_average_speed_empty():
    assert average_speed([], []) == 0.0

def test_needs_charge_low_percentages():
    assert needs_charge(1) is True
    assert needs_charge(19.9) is True

def test_needs_charge_high_percentages():
    assert needs_charge(20) is False
    assert needs_charge(85) is False

def test_log_event_starts_fresh():
    log_event("a")
    assert log_event("b") == ["b"]

def test_log_event_uses_given_history():
    h = ["start"]
    assert log_event("x", h) is h and h == ["start", "x"]

def test_has_arrived_tolerates_float_error():
    assert has_arrived((0.1 + 0.2, 1.0), (0.3, 1.0)) is True

def test_has_arrived_rejects_far_points():
    assert has_arrived((0.0, 0.0), (0.0, 0.1)) is False

def test_robots_in_zone_inclusive():
    a, b, c = R(0, 0), R(5, 5), R(6, 1)
    assert robots_in_zone([a, b, c], (0, 0, 5, 5)) == [a, b]

def test_robots_in_zone_does_not_hide_errors():
    with raises(AttributeError):
        robots_in_zone([R(1, 1), object()], (0, 0, 5, 5))
@@ solution
import math


def average_speed(distances, times):
    if not distances:
        return 0.0
    speeds = [d / t for d, t in zip(distances, times)]
    return sum(speeds) / len(speeds)


def needs_charge(battery, threshold=0.2):
    return battery < threshold * 100


def log_event(event, history=None):
    history = [] if history is None else history
    history.append(event)
    return history


def has_arrived(pos, target, tol=1e-6):
    return all(math.isclose(p, t, abs_tol=tol) for p, t in zip(pos, target))


def robots_in_zone(robots, zone):
    x1, y1, x2, y2 = zone
    return [r for r in robots if x1 <= r.x <= x2 and y1 <= r.y <= y2]
@@ notes
**Review summary, in priority order:** `average_speed` crashes on empty input and skips the last segment (off-by-one). `needs_charge` guesses the unit, so 1% reads as "doesn't need charge". `has_arrived` uses float equality. `log_event` has a mutable default. `robots_in_zone` swallows every error with a bare `except`. Readability: unpacking `zone` into named variables beats `zone[0]..zone[3]`.
```

```exercise
title: Bug hunt · five Python gotchas
kind: fix
time: 15 min
@@ prompt
Each function has exactly one classic gotcha. Fix them so they match their docstrings.
@@ starter
def build_alerts(thresholds):
    """Return {name: check} where check(value) is True when value exceeds that name's limit."""
    alerts = {}
    for name, limit in thresholds.items():
        alerts[name] = lambda value: value > limit
    return alerts


def remove_offline(robots):
    """robots is {id: status}. Remove offline robots in place and return the dict."""
    for rid in robots:
        if robots[rid] == "offline":
            del robots[rid]
    return robots


def make_grid(rows, cols):
    """Return a rows x cols grid of zeros where every row is independent."""
    return [[0] * cols] * rows


def copy_route(route):
    """Return a fully independent copy of a route: a list of [x, y] waypoints."""
    return route.copy()


def same_status(a, b):
    """True when two status strings are equal."""
    return a is b
@@ tests
def test_alerts_use_their_own_limit():
    alerts = build_alerts({"temp": 50, "load": 100})
    assert alerts["temp"](60) is True
    assert alerts["load"](60) is False

def test_remove_offline_in_place():
    robots = {"R1": "offline", "R2": "ok", "R3": "offline"}
    result = remove_offline(robots)
    assert result is robots and robots == {"R2": "ok"}

def test_grid_rows_are_independent():
    grid = make_grid(2, 3)
    grid[0][0] = 1
    assert grid == [[1, 0, 0], [0, 0, 0]]

def test_route_copy_is_deep():
    route = [[0, 0], [1, 1]]
    copy = copy_route(route)
    copy[0][0] = 99
    assert route == [[0, 0], [1, 1]] and copy[0] == [99, 0]

def test_same_status_compares_values():
    built = "".join(["id", "le"])
    assert same_status(built, "idle") is True
    assert same_status("idle", "busy") is False
@@ solution
import copy


def build_alerts(thresholds):
    """Return {name: check} where check(value) is True when value exceeds that name's limit."""
    return {name: (lambda value, limit=limit: value > limit) for name, limit in thresholds.items()}


def remove_offline(robots):
    """robots is {id: status}. Remove offline robots in place and return the dict."""
    for rid in list(robots):
        if robots[rid] == "offline":
            del robots[rid]
    return robots


def make_grid(rows, cols):
    """Return a rows x cols grid of zeros where every row is independent."""
    return [[0] * cols for _ in range(rows)]


def copy_route(route):
    """Return a fully independent copy of a route: a list of [x, y] waypoints."""
    return copy.deepcopy(route)


def same_status(a, b):
    """True when two status strings are equal."""
    return a == b
```

## Recap

- Learn the 15 bugs in the table until you spot them on sight.
- Fix order: crashes → wrong results → latent bugs → readability → performance.
- Read first, run, list issues out loud, fix one at a time, test, summarise.
