# Debugging

Interview codebases are seeded with bugs on purpose. Spot them fast, fix them in order.

## Bugs to recognize

Mutable default argument: shared across every call.

```python norun
def add(item, items=[]):                 # bug

def add(item, items=None):               # fix
    items = [] if items is None else items
```

Modifying a list while iterating over it skips items.

```python norun
for t in tasks:
    if t.done:
        tasks.remove(t)                  # bug

tasks = [t for t in tasks if not t.done] # fix
```

Looping over a dict gives its keys, not its values.

```python norun
for robot in robots:                     # bug: robot is "R1", a string
    robot.task = None

for robot in robots.values():            # fix
    robot.task = None
```

A function can return `None`, and the caller doesn't check.

```python norun
task = find_task()
task.status = "assigned"                 # bug: crashes if None

if task is not None:                     # fix
    task.status = "assigned"
```

Returning inside the loop: only the first item is checked.

```python norun
for r in robots:
    if r.idle:
        return r
    else:
        return None                      # bug: gives up after the first robot

for r in robots:
    if r.idle:
        return r
return None                              # fix: after checking every robot
```

Expecting a method to change the value in place.

```python norun
name.upper()                             # bug: strings can't change, the result is lost
tasks = tasks.sort()                     # bug: sort() returns None

name = name.upper()                      # fix
tasks.sort()                             # fix
```

Wrong "infinity" when searching for a minimum.

```python norun
best = 0                                 # bug: nothing is ever < 0

best = math.inf                          # fix
```

Float equality.

```python norun
if pos == target:                        # bug

if math.isclose(pos, target):            # fix
```

Off-by-one.

```python norun
for i in range(len(items) - 1):          # bug: skips the last item

for i in range(len(items)):              # fix
```

Division by zero on empty input.

```python norun
avg = sum(nums) / len(nums)                  # bug: crashes on []

avg = sum(nums) / len(nums) if nums else 0   # fix
```

Bare `except` hides real errors.

```python norun
try: ...
except: pass                             # bug

except ValueError: ...                   # fix: catch what you expect
```

Shared object between instances (class attribute).

```python norun
class Robot:
    tasks = []                           # bug: shared by every Robot

class Robot:
    def __init__(self):
        self.tasks = []                  # fix: own list per instance
```

Subclass `__init__` without `super().__init__()`.

```python norun
class Drone(Robot):
    def __init__(self, robot_id, altitude):
        self.altitude = altitude         # bug: Robot's attributes are never set

class Drone(Robot):
    def __init__(self, robot_id, altitude):
        super().__init__(robot_id)       # fix
        self.altitude = altitude
```

Forgetting to reset or update state.

```python norun
robot.busy = True    # bug: ...but never set back to False on completion

robot.busy = False   # fix: reset when the task finishes
```

`KeyError` from a missing dict key.

```python norun
value = settings["timeout"]          # bug: crashes if missing

value = settings.get("timeout", 30)  # fix
```

Falsy values treated as missing.

```python norun
if not count:         # bug: also true for 0

if count is None:     # fix
```

Assignment doesn't copy: both names point to the same list.

```python norun
backup = tasks                           # bug: changing tasks changes backup

backup = tasks.copy()                    # fix
```

Shallow copy shares nested objects.

```python norun
new_grid = grid.copy()            # bug: rows are still shared

new_grid = copy.deepcopy(grid)    # fix
```

## Exercises

```quiz
? What does this print?
~~~
def register(robot_id, registry={}):
    registry[robot_id] = "idle"
    return registry

register("R1")
print(register("R2"))
~~~
- `{'R2': 'idle'}`
* `{'R1': 'idle', 'R2': 'idle'}`
- `{}`
- `TypeError`
> The default dict is created once and shared by every call. Default to `None` instead.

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
- `[1, 2, 2, 3]`
- `RuntimeError`
> Removing an item shifts the list left, so the loop skips the second `2`.

? What happens?
~~~
robots = {"R1": "offline", "R2": "ok"}
for rid in robots:
    if robots[rid] == "offline":
        del robots[rid]
~~~
- `R1` is removed
- Nothing changes
* `RuntimeError`
- `KeyError`
> A dict can't change size while you loop over it. Loop over `list(robots)`, or build a new dict.

? What does this print?
~~~
batteries = {"R1": 80, "R2": 45}
for b in batteries:
    print(b, end=" ")
~~~
* `R1 R2`
- `80 45`
- `('R1', 80) ('R2', 45)`
- `TypeError`
> Looping over a dict gives its keys. Use `.values()` for the values, or `.items()` for both.

? What happens?
~~~
def find(robots, rid):
    for r in robots:
        if r["id"] == rid:
            return r

robot = find([{"id": "R1"}], "R2")
print(robot["id"])
~~~
- It prints `R2`
- It prints `None`
* `TypeError`
- `KeyError`
> `find` returns `None` when nothing matches, and `None["id"]` raises `TypeError`.

? What does this print?
~~~
def first_idle(robots):
    for r in robots:
        if r["idle"]:
            return r["id"]
        else:
            return None

print(first_idle([{"id": "R1", "idle": False}, {"id": "R2", "idle": True}]))
~~~
- `R2`
* `None`
- `R1`
- `IndexError`
> `return None` runs on the first robot, so `R2` is never checked. Return `None` after the loop.

? What does this print?
~~~
name = "scout"
name.upper()
print(name)
~~~
- `SCOUT`
* `scout`
- `None`
- `Scout`
> Strings can't change. `upper()` returns a new string, so write `name = name.upper()`.

? What does this print?
~~~
nums = [3, 1, 2]
result = nums.sort()
print(result)
~~~
- `[1, 2, 3]`
* `None`
- `[3, 1, 2]`
- `TypeError`
> `sort()` sorts in place and returns `None`. Use `sorted(nums)` for a new list.

? What does this print?
~~~
temps = [-5, -2, -8]
best = 0
for t in temps:
    if t > best:
        best = t
print(best)
~~~
- `-2`
* `0`
- `-8`
- `None`
> No reading is above `0`, so `best` never changes. Use `max(temps)`, or start from `-math.inf`.

? What does this print?
~~~
print(0.1 + 0.2 == 0.3)
~~~
- `True`
* `False`
- `TypeError`
- `None`
> Floats aren't exact. Use `math.isclose(0.1 + 0.2, 0.3)`.

? What does this print?
~~~
robots = ["R1", "R2", "R3"]
for i in range(1, len(robots)):
    print(robots[i], end=" ")
~~~
- `R1 R2 R3`
* `R2 R3`
- `R1 R2`
- `IndexError`
> `range(1, ...)` starts at index 1, so the first robot is skipped.

? What happens?
~~~
batteries = []
print(max(batteries))
~~~
- It prints `0`
- It prints `None`
* `ValueError`
- `IndexError`
> `max()` of an empty list raises. Use `max(batteries, default=None)`.

? What does this print?
~~~
def parse(text):
    try:
        return int(text)
    except:
        return 0

print(parse(None))
~~~
- `TypeError`
* `0`
- `None`
- `ValueError`
> The bare `except` also hides the `TypeError` from `int(None)`. Catch only `ValueError`.

? What does this print?
~~~
class Robot:
    tasks = []

    def __init__(self, robot_id):
        self.id = robot_id

r1, r2 = Robot("R1"), Robot("R2")
r1.tasks.append("T1")
print(r2.tasks)
~~~
- `[]`
* `['T1']`
- `AttributeError`
- `None`
> `tasks` is defined on the class, so both robots share one list. Create it in `__init__`.

? What happens?
~~~
class Robot:
    def __init__(self, robot_id):
        self.id = robot_id

class Drone(Robot):
    def __init__(self, robot_id, altitude):
        self.altitude = altitude

print(Drone("D1", 50).id)
~~~
- It prints `D1`
- It prints `None`
* `AttributeError`
- It prints `50`
> `Drone.__init__` replaces `Robot.__init__`, so `id` is never set. Call `super().__init__(robot_id)` first.

? What does this print?
~~~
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
~~~
- `False`
* `True`
- `None`
- `AttributeError`
> `finish()` clears the task but never resets `busy`.

? What happens?
~~~
counts = {}
for zone in ["A", "B", "A"]:
    counts[zone] += 1
print(counts)
~~~
- `{'A': 2, 'B': 1}`
- `{}`
* `KeyError`
- `{'A': 1, 'B': 1}`
> `counts["A"]` doesn't exist yet. Use `counts.get(zone, 0) + 1`.

? What does this print?
~~~
def speed_or_default(speed):
    return speed or 1.0

print(speed_or_default(0))
~~~
- `0`
* `1.0`
- `None`
- `False`
> `0` is falsy, so `or` replaces it. Use `1.0 if speed is None else speed`.

? What does this print?
~~~
tasks = ["T1"]
backup = tasks
tasks.append("T2")
print(backup)
~~~
- `['T1']`
* `['T1', 'T2']`
- `['T2']`
- `None`
> `backup = tasks` gives the same list a second name. Use `tasks.copy()` for a real copy.

? What does this print?
~~~
route = [[0, 0], [1, 1]]
backup = route.copy()
backup[0][0] = 9
print(route)
~~~
- `[[0, 0], [1, 1]]`
* `[[9, 0], [1, 1]]`
- `[[9, 9], [1, 1]]`
- `TypeError`
> `.copy()` is shallow, so the inner lists are shared. Use `copy.deepcopy(route)`.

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
> `* 2` repeats the same row object. Build each row separately: `[[0] * 2 for _ in range(2)]`.
```

```drill
@@ title Code exercises
title: Shared robot state
kind: fix
time: 8 min
@@ prompt
Each robot should have its own tasks, history and zones. Right now a change to one robot shows up in the others. The code has 3 bugs.
@@ starter
DEFAULTS = {"speed": 1.0, "zones": ["A"]}


class Robot:
    history = []

    def __init__(self, robot_id, tasks=[]):
        self.id = robot_id
        self.tasks = tasks
        self.settings = DEFAULTS.copy()

    def add_task(self, task):
        self.tasks.append(task)
        self.history.append(task)

    def allow_zone(self, zone):
        self.settings["zones"].append(zone)


r1, r2 = Robot("R1"), Robot("R2")
r1.add_task("T1")
r1.allow_zone("B")
print(r2.tasks)              # []
print(r2.history)            # []
print(r2.settings["zones"])  # ['A']
@@ tests
def test_tasks_are_separate():
    a, b = Robot("R1"), Robot("R2")
    a.add_task("T1")
    assert b.tasks == []

def test_history_is_separate():
    a, b = Robot("R1"), Robot("R2")
    a.add_task("T1")
    assert a.history == ["T1"]
    assert b.history == []

def test_zones_are_separate():
    a, b = Robot("R1"), Robot("R2")
    a.allow_zone("B")
    assert b.settings["zones"] == ["A"]
    assert DEFAULTS["zones"] == ["A"]

def test_given_tasks_are_used():
    assert Robot("R1", ["T9"]).tasks == ["T9"]
@@ solution
import copy

DEFAULTS = {"speed": 1.0, "zones": ["A"]}


class Robot:
    def __init__(self, robot_id, tasks=None):
        self.id = robot_id
        self.tasks = tasks if tasks is not None else []
        self.history = []
        self.settings = copy.deepcopy(DEFAULTS)

    def add_task(self, task):
        self.tasks.append(task)
        self.history.append(task)

    def allow_zone(self, zone):
        self.settings["zones"].append(zone)


r1, r2 = Robot("R1"), Robot("R2")
r1.add_task("T1")
r1.allow_zone("B")
print(r2.tasks)
print(r2.history)
print(r2.settings["zones"])
@@ hint
Look for objects that are created once and then shared: a default argument, a class attribute, and a copy that only goes one level deep.
@@@
title: Task clean-up
kind: fix
time: 8 min
@@ prompt
`remove_done` returns the tasks that aren't done. `free_all` clears every robot's task. `archive` returns a copy of the tasks and empties the original list. The code has 3 bugs.
@@ starter
def remove_done(tasks):
    for t in tasks:
        if t["done"]:
            tasks.remove(t)
    return tasks


def free_all(robots):
    for robot in robots:
        robot["task"] = None


def archive(tasks):
    backup = tasks
    tasks.clear()
    return backup


tasks = [{"id": 1, "done": True}, {"id": 2, "done": True}, {"id": 3, "done": False}]
print(remove_done(tasks))       # [{'id': 3, 'done': False}]
print(archive(["T1", "T2"]))    # ['T1', 'T2']

robots = {"R1": {"task": "T1"}, "R2": {"task": None}}
free_all(robots)
print(robots)                   # {'R1': {'task': None}, 'R2': {'task': None}}
@@ tests
def test_consecutive_done_tasks_are_removed():
    tasks = [{"id": 1, "done": True}, {"id": 2, "done": True}, {"id": 3, "done": False}]
    assert remove_done(tasks) == [{"id": 3, "done": False}]

def test_free_all():
    robots = {"R1": {"task": "T1"}, "R2": {"task": "T2"}}
    free_all(robots)
    assert robots == {"R1": {"task": None}, "R2": {"task": None}}

def test_archive_returns_a_copy_and_clears():
    tasks = ["T1", "T2"]
    backup = archive(tasks)
    assert backup == ["T1", "T2"]
    assert tasks == []
@@ solution
def remove_done(tasks):
    return [t for t in tasks if not t["done"]]


def free_all(robots):
    for robot in robots.values():
        robot["task"] = None


def archive(tasks):
    backup = tasks.copy()
    tasks.clear()
    return backup


tasks = [{"id": 1, "done": True}, {"id": 2, "done": True}, {"id": 3, "done": False}]
print(remove_done(tasks))
print(archive(["T1", "T2"]))

robots = {"R1": {"task": "T1"}, "R2": {"task": None}}
free_all(robots)
print(robots)
@@ hint
Check what each loop changes and what it loops over, and whether `backup` is really a copy.
@@@
title: Find an idle robot
kind: fix
time: 8 min
@@ prompt
`Drone` is a `Robot` with an `altitude`. `find_idle` returns the first idle robot, or `None`. `assign` gives a task to that robot and returns its id, or `None` if no robot is idle. The code has 3 bugs.
@@ starter
class Robot:
    def __init__(self, robot_id):
        self.id = robot_id
        self.task = None


class Drone(Robot):
    def __init__(self, robot_id, altitude):
        self.altitude = altitude


def find_idle(robots):
    for r in robots:
        if r.task is None:
            return r
        else:
            return None


def assign(robots, task_id):
    robot = find_idle(robots)
    robot.task = task_id
    return robot.id


robots = [Robot("R1"), Drone("D1", 50)]
print(assign(robots, "T1"))   # R1
print(assign(robots, "T2"))   # D1
print(assign(robots, "T3"))   # None
@@ tests
def test_drone_is_a_full_robot():
    d = Drone("D1", 50)
    assert (d.id, d.task, d.altitude) == ("D1", None, 50)

def test_skips_busy_robots():
    robots = [Robot("R1"), Robot("R2")]
    robots[0].task = "T0"
    assert find_idle(robots) is robots[1]

def test_no_idle_robot_returns_none():
    robots = [Robot("R1")]
    assign(robots, "T1")
    assert assign(robots, "T2") is None

def test_assigns_in_order():
    robots = [Robot("R1"), Drone("D1", 50)]
    assert assign(robots, "T1") == "R1"
    assert assign(robots, "T2") == "D1"
@@ solution
class Robot:
    def __init__(self, robot_id):
        self.id = robot_id
        self.task = None


class Drone(Robot):
    def __init__(self, robot_id, altitude):
        super().__init__(robot_id)
        self.altitude = altitude


def find_idle(robots):
    for r in robots:
        if r.task is None:
            return r
    return None


def assign(robots, task_id):
    robot = find_idle(robots)
    if robot is None:
        return None
    robot.task = task_id
    return robot.id


robots = [Robot("R1"), Drone("D1", 50)]
print(assign(robots, "T1"))
print(assign(robots, "T2"))
print(assign(robots, "T3"))
@@ hint
Check what `Drone` gets from `Robot`, where the loop gives up, and what `assign` does when no robot is found.
@@@
title: Battery report
kind: fix
time: 8 min
@@ prompt
`average_battery` returns `0.0` when there are no robots, `lowest_battery` returns `None` when there are no robots, and `total_distance` adds every leg of a route. The code has 3 bugs.
@@ starter
def average_battery(levels):
    return sum(levels) / len(levels)


def lowest_battery(levels):
    lowest = 0
    for level in levels:
        if level < lowest:
            lowest = level
    return lowest


def total_distance(legs):
    total = 0
    for i in range(len(legs) - 1):
        total += legs[i]
    return total


print(average_battery([80, 60]))   # 70.0
print(lowest_battery([80, 60]))    # 60
print(total_distance([2, 3, 5]))   # 10
@@ tests
def test_average():
    assert average_battery([80, 60]) == 70.0

def test_average_of_no_robots():
    assert average_battery([]) == 0.0

def test_lowest():
    assert lowest_battery([80, 60, 90]) == 60

def test_lowest_of_no_robots():
    assert lowest_battery([]) is None

def test_total_distance():
    assert total_distance([2, 3, 5]) == 10
    assert total_distance([4]) == 4
@@ solution
def average_battery(levels):
    if not levels:
        return 0.0
    return sum(levels) / len(levels)


def lowest_battery(levels):
    return min(levels, default=None)


def total_distance(legs):
    total = 0
    for leg in legs:
        total += leg
    return total


print(average_battery([80, 60]))
print(lowest_battery([80, 60]))
print(total_distance([2, 3, 5]))
@@ hint
For each function, ask what happens with an empty list, what the first comparison is against, and whether the loop reaches the last item.
@@@
title: Bug hunt · TaskManager
kind: fix
time: 30 min
timer: 30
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
