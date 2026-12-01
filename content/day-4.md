# Build a system

Today you build a small warehouse task manager, revisiting the key concepts from Days 1–3.

```exercise
title: Warehouse task manager
kind: build
time: 60 min
timer: 60
@@ prompt
Build a task scheduler for warehouse robots. Requirements arrive one stage at a time, and each one changes the code you already have. Pass **Check** to unlock the next.
@@ stage Set up robots and tasks
Each robot is a `Robot` with an `id`, a position `pos`, and the `task` it's working on (`None` by default). Each task is a `Task` with an `id`, a `priority` and a `location`.

Fill in these two classes in `models.py`.

Then start `TaskManager` in `manager.py`. It keeps track of robots and tasks with `add_robot`, `add_task` and `get_robot`, which returns `None` for an unknown id.
@@ hint
- `@dataclass` writes `__init__` and a readable `print()` for you. Give `task` a default of `None`.
- Keep robots in a dict keyed by id. `dict.get` returns `None` for a missing key.
- Tasks go out oldest first, so keep them in a FIFO queue: a `deque` from `collections`.
@@ solution
# --- models
from dataclasses import dataclass


@dataclass
class Robot:
    id: str
    pos: tuple
    task: str | None = None


@dataclass
class Task:
    id: str
    priority: int
    location: tuple


# --- rules
# Empty for now.


# --- manager
from collections import deque


class TaskManager:
    def __init__(self):
        self.robots = {}
        self.tasks = deque()

    def add_robot(self, robot):
        self.robots[robot.id] = robot

    def add_task(self, task):
        self.tasks.append(task)

    def get_robot(self, robot_id):
        return self.robots.get(robot_id)


# --- main
manager = TaskManager()
manager.add_robot(Robot("R1", (0, 0)))
manager.add_task(Task("T1", 1, (1, 1)))

print(manager.get_robot("R1"))    # Robot(id='R1', pos=(0, 0), task=None)
print(manager.get_robot("R9"))    # None
@@ stage Hand out tasks
Add `assign_next()` to `TaskManager`. It gives the oldest task to the first idle robot and returns `(robot_id, task_id)`, or `None` if there's nothing to assign.
@@ main
manager = TaskManager()
manager.add_robot(Robot("R1", (0, 0)))
manager.add_robot(Robot("R2", (9, 9)))
manager.add_task(Task("T1", 1, (1, 1)))
manager.add_task(Task("T2", 9, (8, 8)))

print(manager.assign_next())    # ('R1', 'T1')
print(manager.assign_next())    # ('R2', 'T2')
@@ hint
- A robot is idle when its `task` is `None`.
- `popleft()` takes the oldest task off the `deque`.
- Check there's a task **and** an idle robot before taking the task off the queue.
@@ solution
# --- models
from dataclasses import dataclass


@dataclass
class Robot:
    id: str
    pos: tuple
    task: str | None = None


@dataclass
class Task:
    id: str
    priority: int
    location: tuple


# --- rules
# Empty for now.


# --- manager
from collections import deque


class TaskManager:
    def __init__(self):
        self.robots = {}
        self.tasks = deque()

    def add_robot(self, robot):
        self.robots[robot.id] = robot

    def add_task(self, task):
        self.tasks.append(task)

    def get_robot(self, robot_id):
        return self.robots.get(robot_id)

    def assign_next(self):
        idle = [r for r in self.robots.values() if r.task is None]
        if not idle or not self.tasks:
            return None
        task = self.tasks.popleft()
        robot = idle[0]
        robot.task = task.id
        return robot.id, task.id


# --- main
manager = TaskManager()
manager.add_robot(Robot("R1", (0, 0)))
manager.add_robot(Robot("R2", (9, 9)))
manager.add_task(Task("T1", 1, (1, 1)))
manager.add_task(Task("T2", 9, (8, 8)))

print(manager.assign_next())    # ('R1', 'T1')
print(manager.assign_next())    # ('R2', 'T2')
@@ stage Prioritise urgent tasks
Right now tasks go out in the order they were added, so an urgent task can wait behind routine ones. Change `assign_next()` so the task with the highest `priority` goes out first. Tasks with the same priority still go out in the order they were added.
@@ main
manager = TaskManager()
manager.add_robot(Robot("R1", (0, 0)))
manager.add_robot(Robot("R2", (9, 9)))
manager.add_task(Task("T1", 1, (1, 1)))
manager.add_task(Task("T2", 9, (8, 8)))

print(manager.assign_next())    # ('R1', 'T2')
print(manager.assign_next())    # ('R2', 'T1')
@@ hint
- Replace the `deque` with a heap (`heapq`). It pops the smallest item first, so store the priority as a negative number.
- Push a tuple with a counter from `itertools.count()` after the priority. When priorities tie, the counter keeps the order they were added.
@@ solution
# --- models
from dataclasses import dataclass


@dataclass
class Robot:
    id: str
    pos: tuple
    task: str | None = None


@dataclass
class Task:
    id: str
    priority: int
    location: tuple


# --- rules
# Empty for now.


# --- manager
import heapq
import itertools


class TaskManager:
    def __init__(self):
        self.robots = {}
        self.queue = []
        self.counter = itertools.count()

    def add_robot(self, robot):
        self.robots[robot.id] = robot

    def add_task(self, task):
        heapq.heappush(self.queue, (-task.priority, next(self.counter), task))

    def get_robot(self, robot_id):
        return self.robots.get(robot_id)

    def assign_next(self):
        idle = [r for r in self.robots.values() if r.task is None]
        if not idle or not self.queue:
            return None
        _, _, task = heapq.heappop(self.queue)
        robot = idle[0]
        robot.task = task.id
        return robot.id, task.id


# --- main
manager = TaskManager()
manager.add_robot(Robot("R1", (0, 0)))
manager.add_robot(Robot("R2", (9, 9)))
manager.add_task(Task("T1", 1, (1, 1)))
manager.add_task(Task("T2", 9, (8, 8)))

print(manager.assign_next())    # ('R1', 'T2')
print(manager.assign_next())    # ('R2', 'T1')
@@ stage Send the closest robot
Right now the first idle robot gets the task, even when another idle robot is much closer. Change `assign_next()` so the task goes to the idle robot closest to the task's `location`.
@@ main
manager = TaskManager()
manager.add_robot(Robot("R1", (0, 0)))
manager.add_robot(Robot("R2", (9, 9)))
manager.add_task(Task("T1", 1, (1, 1)))
manager.add_task(Task("T2", 9, (8, 8)))

print(manager.assign_next())    # ('R2', 'T2')
print(manager.assign_next())    # ('R1', 'T1')
@@ hint
`math.dist(a, b)` gives the distance between two points. `min()` with a `key` picks the closest robot.
@@ solution
# --- models
from dataclasses import dataclass


@dataclass
class Robot:
    id: str
    pos: tuple
    task: str | None = None


@dataclass
class Task:
    id: str
    priority: int
    location: tuple


# --- rules
# Empty for now.


# --- manager
import heapq
import itertools
import math


class TaskManager:
    def __init__(self):
        self.robots = {}
        self.queue = []
        self.counter = itertools.count()

    def add_robot(self, robot):
        self.robots[robot.id] = robot

    def add_task(self, task):
        heapq.heappush(self.queue, (-task.priority, next(self.counter), task))

    def get_robot(self, robot_id):
        return self.robots.get(robot_id)

    def assign_next(self):
        idle = [r for r in self.robots.values() if r.task is None]
        if not idle or not self.queue:
            return None
        _, _, task = heapq.heappop(self.queue)
        robot = min(idle, key=lambda r: math.dist(r.pos, task.location))
        robot.task = task.id
        return robot.id, task.id


# --- main
manager = TaskManager()
manager.add_robot(Robot("R1", (0, 0)))
manager.add_robot(Robot("R2", (9, 9)))
manager.add_task(Task("T1", 1, (1, 1)))
manager.add_task(Task("T2", 9, (8, 8)))

print(manager.assign_next())    # ('R2', 'T2')
print(manager.assign_next())    # ('R1', 'T1')
@@ stage Make the rule replaceable
Another warehouse wants to choose robots differently, so the choice shouldn't be hard-coded in `TaskManager`.

In `rules.py`, create a `Rule` base class with a `pick(robots, task)` method, and a `Nearest` rule that inherits from it and holds your closest-robot logic. Then let `TaskManager` take a rule when it's created, using `Nearest()` if none is given. The output stays the same.
@@ main
manager = TaskManager(Nearest())
manager.add_robot(Robot("R1", (0, 0)))
manager.add_robot(Robot("R2", (9, 9)))
manager.add_task(Task("T1", 1, (1, 1)))
manager.add_task(Task("T2", 9, (8, 8)))

print(manager.assign_next())    # ('R2', 'T2')
print(manager.assign_next())    # ('R1', 'T1')
@@ hint
This is the Strategy pattern from Day 3. `assign_next()` calls `self.rule.pick(idle_robots, task)` and no longer knows how the robot is chosen.
@@ solution
# --- models
from dataclasses import dataclass


@dataclass
class Robot:
    id: str
    pos: tuple
    task: str | None = None


@dataclass
class Task:
    id: str
    priority: int
    location: tuple


# --- rules
import math


class Rule:
    def pick(self, robots, task):
        pass


class Nearest(Rule):
    def pick(self, robots, task):
        return min(robots, key=lambda r: math.dist(r.pos, task.location))


# --- manager
import heapq
import itertools


class TaskManager:
    def __init__(self, rule=None):
        self.rule = rule if rule is not None else Nearest()
        self.robots = {}
        self.queue = []
        self.counter = itertools.count()

    def add_robot(self, robot):
        self.robots[robot.id] = robot

    def add_task(self, task):
        heapq.heappush(self.queue, (-task.priority, next(self.counter), task))

    def get_robot(self, robot_id):
        return self.robots.get(robot_id)

    def assign_next(self):
        idle = [r for r in self.robots.values() if r.task is None]
        if not idle or not self.queue:
            return None
        _, _, task = heapq.heappop(self.queue)
        robot = self.rule.pick(idle, task)
        robot.task = task.id
        return robot.id, task.id


# --- main
manager = TaskManager(Nearest())
manager.add_robot(Robot("R1", (0, 0)))
manager.add_robot(Robot("R2", (9, 9)))
manager.add_task(Task("T1", 1, (1, 1)))
manager.add_task(Task("T2", 9, (8, 8)))

print(manager.assign_next())    # ('R2', 'T2')
print(manager.assign_next())    # ('R1', 'T1')
@@ stage Complete tasks
The dashboard needs to know when work is done.

Add `complete(robot_id)` to `TaskManager`: it moves the robot to its task's location and makes it idle again. Then add `subscribe(observer)`, so that `complete()` can call `observer.update(task_id)` on every observer that subscribed.
@@ main
manager = TaskManager(Nearest())
manager.add_robot(Robot("R1", (0, 0)))
manager.add_robot(Robot("R2", (9, 9)))
manager.add_task(Task("T1", 1, (1, 1)))
manager.add_task(Task("T2", 9, (8, 8)))

print(manager.assign_next())    # ('R2', 'T2')
print(manager.assign_next())    # ('R1', 'T1')


class Dashboard:
    def update(self, task_id):
        print("done:", task_id)


manager.subscribe(Dashboard())
manager.complete("R2")              # done: T2
robot = manager.get_robot("R2")
print(robot.pos, robot.task)        # (8, 8) None
@@ hint
- `complete()` only has the task's id, so keep tasks in a dict by id too.
- This is the Observer pattern from Day 3: keep a list of observers and loop over it.
@@ starter
# --- models
from dataclasses import dataclass


class Robot:
    pass


class Task:
    pass


# --- rules
# Empty for now.


# --- manager
class TaskManager:
    pass


# --- main
manager = TaskManager()
manager.add_robot(Robot("R1", (0, 0)))
manager.add_task(Task("T1", 1, (1, 1)))

print(manager.get_robot("R1"))    # Robot(id='R1', pos=(0, 0), task=None)
print(manager.get_robot("R9"))    # None
@@ tests
class Recorder:
    def __init__(self):
        self.seen = []

    def update(self, task_id):
        self.seen.append(task_id)

def test_1_robot_and_task_fields():
    r, t = Robot("R1", (0, 0)), Task("T1", 5, (3, 4))
    assert (r.id, r.pos, r.task) == ("R1", (0, 0), None)
    assert (t.id, t.priority, t.location) == ("T1", 5, (3, 4))

def test_1_get_robot_by_id():
    m = TaskManager()
    r = Robot("R1", (0, 0))
    m.add_robot(r)
    assert m.get_robot("R1") is r
    assert m.get_robot("R9") is None
    assert TaskManager().get_robot("R1") is None

def test_2_tasks_go_in_the_order_added():
    m = TaskManager()
    m.add_robot(Robot("R1", (0, 0)))
    m.add_robot(Robot("R2", (0, 0)))
    m.add_task(Task("A", 5, (0, 0)))
    m.add_task(Task("B", 5, (0, 0)))
    assert m.assign_next() == ("R1", "A")
    assert m.assign_next() == ("R2", "B")
    assert m.get_robot("R1").task == "A"

def test_2_tasks_wait_for_an_idle_robot():
    m = TaskManager()
    assert m.assign_next() is None
    m.add_task(Task("A", 5, (0, 0)))
    assert m.assign_next() is None
    m.add_robot(Robot("R1", (0, 0)))
    assert m.assign_next() == ("R1", "A")
    m.add_task(Task("B", 5, (0, 0)))
    assert m.assign_next() is None

def test_3_most_urgent_task_first():
    m = TaskManager()
    for i in range(3):
        m.add_robot(Robot(f"R{i}", (0, 0)))
    m.add_task(Task("low", 1, (0, 0)))
    m.add_task(Task("high", 9, (0, 0)))
    m.add_task(Task("mid", 5, (0, 0)))
    assert [m.assign_next()[1] for _ in range(3)] == ["high", "mid", "low"]

def test_3_equal_priorities_keep_their_order():
    m = TaskManager()
    for i in range(3):
        m.add_robot(Robot(f"R{i}", (0, 0)))
    m.add_task(Task("A", 3, (0, 0)))
    m.add_task(Task("urgent", 9, (0, 0)))
    m.add_task(Task("B", 3, (0, 0)))
    assert [m.assign_next()[1] for _ in range(3)] == ["urgent", "A", "B"]

def test_4_closest_idle_robot_gets_the_task():
    m = TaskManager()
    m.add_robot(Robot("R1", (0, 0)))
    m.add_robot(Robot("R2", (9, 9)))
    m.add_task(Task("T1", 5, (8, 8)))
    assert m.assign_next() == ("R2", "T1")

def test_4_busy_robots_are_skipped():
    m = TaskManager()
    m.add_robot(Robot("R1", (0, 0)))
    m.add_robot(Robot("R2", (9, 9)))
    m.add_task(Task("T1", 9, (9, 9)))
    m.add_task(Task("T2", 1, (9, 9)))
    assert m.assign_next() == ("R2", "T1")
    assert m.assign_next() == ("R1", "T2")

def test_5_nearest_is_a_rule():
    rule = Nearest()
    assert isinstance(rule, Rule)
    robots = [Robot("R1", (0, 0)), Robot("R2", (9, 9))]
    assert rule.pick(robots, Task("T1", 5, (8, 8))).id == "R2"

def test_5_any_rule_plugs_in():
    class First(Rule):
        def pick(self, robots, task):
            return robots[0]
    m = TaskManager(First())
    m.add_robot(Robot("R1", (0, 0)))
    m.add_robot(Robot("R2", (5, 5)))
    m.add_task(Task("T1", 5, (5, 5)))
    assert m.assign_next() == ("R1", "T1")

def test_6_complete_moves_robot_and_frees_it():
    m = TaskManager()
    m.add_robot(Robot("R1", (0, 0)))
    m.add_task(Task("T1", 5, (3, 4)))
    m.assign_next()
    m.complete("R1")
    r = m.get_robot("R1")
    assert (r.pos, r.task) == ((3, 4), None)
    m.add_task(Task("T2", 5, (0, 0)))
    assert m.assign_next() == ("R1", "T2")

def test_6_observers_are_notified():
    m, recorder = TaskManager(), Recorder()
    m.subscribe(recorder)
    m.add_robot(Robot("R1", (0, 0)))
    m.add_task(Task("T1", 5, (3, 4)))
    m.assign_next()
    m.complete("R1")
    assert recorder.seen == ["T1"]
@@ solution
# --- models
from dataclasses import dataclass


@dataclass
class Robot:
    id: str
    pos: tuple
    task: str | None = None


@dataclass
class Task:
    id: str
    priority: int
    location: tuple


# --- rules
import math


class Rule:
    def pick(self, robots, task):
        pass


class Nearest(Rule):
    def pick(self, robots, task):
        return min(robots, key=lambda r: math.dist(r.pos, task.location))


# --- manager
import heapq
import itertools


class TaskManager:
    def __init__(self, rule=None):
        self.rule = rule if rule is not None else Nearest()
        self.robots = {}
        self.tasks = {}
        self.queue = []
        self.counter = itertools.count()
        self.observers = []

    def add_robot(self, robot):
        self.robots[robot.id] = robot

    def add_task(self, task):
        self.tasks[task.id] = task
        heapq.heappush(self.queue, (-task.priority, next(self.counter), task))

    def get_robot(self, robot_id):
        return self.robots.get(robot_id)

    def assign_next(self):
        idle = [r for r in self.robots.values() if r.task is None]
        if not idle or not self.queue:
            return None
        _, _, task = heapq.heappop(self.queue)
        robot = self.rule.pick(idle, task)
        robot.task = task.id
        return robot.id, task.id

    def subscribe(self, observer):
        self.observers.append(observer)

    def complete(self, robot_id):
        robot = self.robots[robot_id]
        task = self.tasks[robot.task]
        robot.pos = task.location
        robot.task = None
        for observer in self.observers:
            observer.update(task.id)


# --- main
manager = TaskManager(Nearest())
manager.add_robot(Robot("R1", (0, 0)))
manager.add_robot(Robot("R2", (9, 9)))
manager.add_task(Task("T1", 1, (1, 1)))
manager.add_task(Task("T2", 9, (8, 8)))

print(manager.assign_next())    # ('R2', 'T2')
print(manager.assign_next())    # ('R1', 'T1')


class Dashboard:
    def update(self, task_id):
        print("done:", task_id)


manager.subscribe(Dashboard())
manager.complete("R2")              # done: T2
robot = manager.get_robot("R2")
print(robot.pos, robot.task)        # (8, 8) None
@@ followup
<details><summary>Why push <code>next(counter)</code> between the priority and the task?</summary>

Tuples compare left to right. When priorities tie, the counter decides, so tasks added first come out first. It also means two `Task` objects are never compared with each other.
</details>

<details><summary>How fast is <code>assign_next()</code> with 1,000 robots?</summary>

Popping the task is O(log n), but finding idle robots scans all of them: O(r). Keeping idle robots in a set would avoid the scan.
</details>

<details><summary>How would you stop robots with a low battery from being chosen?</summary>

Write a new rule, for example `NearestCharged(Rule)`, that skips robots below a battery level, and pass it in: `TaskManager(NearestCharged())`. `TaskManager` itself doesn't change.
</details>
```
