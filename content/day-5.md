# Debugging

Interview codebases are seeded with bugs on purpose. Spot them fast, fix them in order.

## Bugs to recognize

Eight patterns cover the bugs interviewers plant most often. Go through each tab.

```tabs
@@ tab Mutable defaults
A default argument is created **once**, when the function is defined, not on every call. The same applies to a class attribute: it is shared by every instance.

~~~python
def add(item, items=[]):
    items.append(item)
    return items

print(add(1))   # [1]
print(add(2))   # [1, 2], not [2] — the same list is reused
~~~

Fix: default to `None`, and build the list inside the function.

~~~python
def add(item, items=None):
    items = [] if items is None else items
    items.append(item)
    return items
~~~

The same bug happens with a class attribute: it's shared by every instance, not per-object. Build it in `__init__` instead.

~~~python
class Robot:
    def __init__(self):
        self.tasks = []   # own list per instance

# tasks = [] on the class body would be shared by every Robot

r1, r2 = Robot(), Robot()
r1.tasks.append("T1")

print(r2.tasks)   # []
~~~

@@ tab Modifying while iterating
Removing an item from a list while looping over it skips the item right after it, because every later item shifts into the removed slot.

~~~python
nums = [1, 2, 2, 3]

for n in nums:
    if n == 2:
        nums.remove(n)   # skips the second 2

print(nums)   # [1, 2, 3]
~~~

Fix: build a new collection instead of changing the one you're looping over.

~~~python
nums = [1, 2, 2, 3]
nums = [n for n in nums if n != 2]

print(nums)   # [1, 3]
~~~

Changing a dict's size while iterating over it raises `RuntimeError`. Loop over `list(d)` instead.

@@ tab None returns
A function that falls through without a `return` gives back `None`. So do in-place methods like `list.sort()` and `list.append()`.

~~~python
def find(nums, target):
    for n in nums:
        if n == target:
            return n
    # no match: returns None

result = find([1, 2, 3], 9)
print(result)   # None

if result is not None:
    print(result * 2)
~~~

The caller must check for `None` before using the result, or it crashes.

Watch for the same trap with `sorted()` vs `sort()`:

~~~python
nums = [3, 1, 2]

print(sorted(nums))   # [1, 2, 3], a new list
print(nums.sort())    # None, sorts in place
~~~

@@ tab Wrong starting value
Searching for a minimum from `best = 0` fails whenever every value is positive, because nothing is ever smaller than `0`.

~~~python
nums = [5, 2, 8]

best = 0
for n in nums:
    if n < best:
        best = n

print(best)   # 0, wrong: nothing was ever smaller
~~~

Fix: start from `math.inf`, or let a built-in handle it.

~~~python
import math

nums = [5, 2, 8]

best = math.inf
for n in nums:
    if n < best:
        best = n

print(best)        # 2
print(min(nums))   # 2, simpler
~~~

`range(len(x) - 1)` has the same shape of bug: it silently skips the last item. Loop over `x` directly, or use `enumerate`.

@@ tab Floats and division
Floats are approximations, so `==` can fail even when two values are "the same" mathematically.

~~~python
print(0.1 + 0.2)          # 0.30000000000000004
print(0.1 + 0.2 == 0.3)   # False
~~~

Fix: compare with a tolerance.

~~~python
import math
print(math.isclose(0.1 + 0.2, 0.3))   # True
~~~

Guard every division whose denominator can be zero, including `len(xs)` on empty input.

~~~python
def average(xs):
    if not xs:
        return 0.0
    return sum(xs) / len(xs)

print(average([]))        # 0.0
print(average([2, 4]))    # 3.0
~~~

@@ tab Swallowed exceptions
A bare `except:` (or `except Exception: pass`) hides every error, including typos and bugs you need to know about.

~~~python
def bad(robot):
    try:
        return robt.speed   # typo: never caught
    except:
        pass

print(bad(object()))   # None, and no one knows why
~~~

Fix: catch only the exception you expect, and let the rest crash loudly.

~~~python
def parse_speed(text):
    try:
        return float(text)
    except ValueError:
        return None

print(parse_speed("2.5"))    # 2.5
print(parse_speed("fast"))   # None
~~~

@@ tab Forgotten state
Every "start" needs a matching "stop". If one function sets a flag, another must clear it, or the object is stuck in that state forever.

~~~python
robot = {"busy": False}
assignments = {}

def assign(robot_id, task_id):
    robot["busy"] = True
    assignments[robot_id] = task_id

def complete(robot_id):
    assignments.pop(robot_id)   # clear the record...
    robot["busy"] = False       # ...and the flag

assign("R1", "T1")
complete("R1")

print(robot, assignments)   # {'busy': False} {}
~~~

When reviewing, trace each piece of state: where is it set, and where is it cleared?

@@ tab Identity vs equality
`==` compares **values**. `is` compares **identity**: whether two names point to the same object.

~~~python
a = [1, 2, 3]
b = [1, 2, 3]

print(a == b)   # True, same values
print(a is b)   # False, different objects
~~~

Use `is` only for singletons: `None`, `True`, `False`, and enum members.

~~~python
value = None
print(value is None)   # True
~~~
```
## Code review process

1. **Read first.** Explain what the code does before touching it.
2. **Run it** with a simple example.
3. **List the issues** you find.
4. **Prioritise:** crashes → wrong results → latent bugs → readability → performance.
5. **Fix one bug at a time**, running the code after each change.
6. **Test each fix.**
7. **Summarise** what changed, and what you'd do next.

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

Quick drill: fix each one, then move on to the longer exercises below.

```drill
@@ title Quick drill
title: Fix: shared default
kind: fix
time: 3 min
@@ prompt
`add_item` is supposed to return a list with just the new item each time it's called without an explicit list. Fix it.
@@ starter
def add_item(item, items=[]):
    items.append(item)
    return items


print(add_item("a"))
print(add_item("b"))
@@ tests
def test_calls_are_independent():
    assert add_item("a") == ["a"]
    assert add_item("b") == ["b"]

def test_explicit_list_still_works():
    mine = ["x"]
    assert add_item("y", mine) == ["x", "y"]

def test_returns_a_fresh_list_by_default():
    assert add_item("z") == ["z"]
@@ solution
def add_item(item, items=None):
    items = [] if items is None else items
    items.append(item)
    return items


print(add_item("a"))
print(add_item("b"))
@@ hint
Default to `None`, then build the real list inside the function: `items = [] if items is None else items`.
@@@
title: Fix: modifying while iterating
kind: fix
time: 3 min
@@ prompt
`remove_done` should return the tasks that aren't done yet, in order. It currently skips a task when two done tasks are next to each other.
@@ starter
def remove_done(tasks):
    for t in tasks:
        if t["done"]:
            tasks.remove(t)
    return tasks


tasks = [{"id": 1, "done": True}, {"id": 2, "done": True}, {"id": 3, "done": False}]
print(remove_done(tasks))
@@ tests
def test_consecutive_done_tasks():
    tasks = [{"id": 1, "done": True}, {"id": 2, "done": True}, {"id": 3, "done": False}]
    assert remove_done(tasks) == [{"id": 3, "done": False}]

def test_no_done_tasks():
    tasks = [{"id": 1, "done": False}]
    assert remove_done(tasks) == [{"id": 1, "done": False}]

def test_empty():
    assert remove_done([]) == []
@@ solution
def remove_done(tasks):
    return [t for t in tasks if not t["done"]]


tasks = [{"id": 1, "done": True}, {"id": 2, "done": True}, {"id": 3, "done": False}]
print(remove_done(tasks))
@@ hint
Build a new list with a comprehension instead of removing items from the list you're looping over.
@@@
title: Fix: None return
kind: fix
time: 4 min
@@ prompt
`assign_task` should mark the matching task `"assigned"` and return it, or return `None` if no task has that ID. Right now it crashes when the ID isn't found.
@@ starter
def assign_task(tasks, task_id):
    task = next((t for t in tasks if t["id"] == task_id), None)
    task["status"] = "assigned"
    return task


tasks = [{"id": 1, "status": "pending"}]
print(assign_task(tasks, 1))
print(assign_task(tasks, 9))
@@ tests
def test_assigns_when_found():
    tasks = [{"id": 1, "status": "pending"}]
    result = assign_task(tasks, 1)
    assert result["status"] == "assigned"

def test_returns_none_when_missing():
    assert assign_task([{"id": 1, "status": "pending"}], 9) is None

def test_does_not_crash_on_empty_list():
    assert assign_task([], 1) is None
@@ solution
def assign_task(tasks, task_id):
    task = next((t for t in tasks if t["id"] == task_id), None)
    if task is None:
        return None
    task["status"] = "assigned"
    return task


tasks = [{"id": 1, "status": "pending"}]
print(assign_task(tasks, 1))
print(assign_task(tasks, 9))
@@ hint
Check `if task is None: return None` before touching `task["status"]`.
@@@
title: Fix: wrong starting value
kind: fix
time: 3 min
@@ prompt
`find_cheapest` should return the smallest cost, or `None` for an empty list. It currently starts from `0`, so it never finds a cost above zero.
@@ starter
def find_cheapest(costs):
    best = 0
    for c in costs:
        if c < best:
            best = c
    return best


print(find_cheapest([5, 2, 8]))
@@ tests
def test_all_positive_costs():
    assert find_cheapest([5, 2, 8]) == 2

def test_negative_costs():
    assert find_cheapest([-5, -2, -8]) == -8

def test_single_item():
    assert find_cheapest([7]) == 7

def test_empty_returns_none():
    assert find_cheapest([]) is None
@@ solution
def find_cheapest(costs):
    return min(costs, default=None)


print(find_cheapest([5, 2, 8]))
@@ hint
Start from `math.inf`, or just use `min(costs, default=None)`.
@@@
title: Fix: division on empty input
kind: fix
time: 3 min
@@ prompt
`average` should return `0.0` for an empty list instead of crashing.
@@ starter
def average(xs):
    return sum(xs) / len(xs)


print(average([2, 4]))
print(average([]))
@@ tests
def test_normal_average():
    assert average([2, 4]) == 3.0

def test_empty_list_does_not_crash():
    assert average([]) == 0.0

def test_single_item():
    assert average([5]) == 5.0
@@ solution
def average(xs):
    if not xs:
        return 0.0
    return sum(xs) / len(xs)


print(average([2, 4]))
print(average([]))
@@ hint
Guard the division: `if not xs: return 0.0`.
@@@
title: Fix: swallowed exception
kind: fix
time: 4 min
@@ prompt
`parse_price` should return a `float`, or `None` if the text isn't a number. Other kinds of errors (like passing `None` instead of a string) should still raise, not disappear.
@@ starter
def parse_price(text):
    try:
        return float(text)
    except:
        pass


print(parse_price("12.5"))
print(parse_price("free"))
@@ tests
def test_valid_number():
    assert parse_price("12.5") == 12.5

def test_invalid_text_returns_none():
    assert parse_price("free") is None

def test_other_errors_still_raise():
    with raises(TypeError):
        parse_price(None)
@@ solution
def parse_price(text):
    try:
        return float(text)
    except ValueError:
        return None


print(parse_price("12.5"))
print(parse_price("free"))
@@ hint
Catch only `ValueError`. A bare `except:` would also hide the `TypeError` from `parse_price(None)`.
@@@
title: Fix: forgotten state
kind: fix
time: 3 min
@@ prompt
A `Robot` should not be `busy` after `finish()`. Right now it stays `busy` forever.
@@ starter
class Robot:
    def __init__(self):
        self.busy = False
        self.task = None

    def start(self, task):
        self.busy = True
        self.task = task

    def finish(self):
        self.task = None


r = Robot()
r.start("T1")
r.finish()
print(r.busy)
@@ tests
def test_not_busy_after_finish():
    r = Robot()
    r.start("T1")
    r.finish()
    assert r.busy is False
    assert r.task is None

def test_can_start_again_after_finishing():
    r = Robot()
    r.start("T1")
    r.finish()
    r.start("T2")
    assert r.busy is True and r.task == "T2"
@@ solution
class Robot:
    def __init__(self):
        self.busy = False
        self.task = None

    def start(self, task):
        self.busy = True
        self.task = task

    def finish(self):
        self.task = None
        self.busy = False


r = Robot()
r.start("T1")
r.finish()
print(r.busy)
@@ hint
`finish()` clears `self.task` but never resets `self.busy`. Every "start" needs a matching "stop".
@@@
title: Fix: identity vs equality
kind: fix
time: 3 min
@@ prompt
`same_record` should compare two values, returning `True` when they're equal, even if they're different objects.
@@ starter
def same_record(a, b):
    return a is b


print(same_record([1, 2], [1, 2]))
@@ tests
def test_equal_but_different_objects():
    assert same_record([1, 2], [1, 2]) is True

def test_different_values():
    assert same_record([1, 2], [3, 4]) is False

def test_equal_strings():
    assert same_record("abc", "abc") is True
@@ solution
def same_record(a, b):
    return a == b


print(same_record([1, 2], [1, 2]))
@@ hint
`is` checks whether it's the same object. Use `==` to compare values.
```

```drill
@@ title Longer exercises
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
@@@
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
@@@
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

- Learn the eight patterns above until you spot them on sight.
- Fix order: crashes → wrong results → latent bugs → readability → performance.
- Read first, run, list issues out loud, fix one at a time, test, summarise.
