# Build a system

Today you build a small warehouse task manager, revisiting the key concepts from Days 1–3.

```exercise
title: Warehouse task manager
kind: build
time: 50 min
timer: 50
@@ prompt
You're joining a team that runs a fleet of warehouse robots. Your job is to implement the core of their task scheduler.

**Requirements**

- The most urgent pending task goes to the closest idle robot. Tasks with equal priority are handled in the order they were added.
- When a robot completes a task, it moves to the task's location, becomes idle, and every subscribed observer is notified.
- The rule for choosing a robot must be replaceable without changing `TaskManager`.

The classes and methods are already set up in `models.py`, `rules.py` and `manager.py`, with a docstring describing what each one should do.

**Suggested approach:** start with `models.py`, then implement `TaskManager` one method at a time. Write `Nearest` when you reach `assign_next()`, and run `main.py` as you go.
@@ starter
# --- models
from dataclasses import dataclass


class Robot:
    """A robot: id, pos (x, y), and task (its current task id, or None)."""


class Task:
    """A task: id, priority (higher is more urgent), and location (x, y)."""


# --- rules
import math


class Rule:
    """Base class for rules that choose which robot does a task."""

    def pick(self, robots, task):
        pass


class Nearest:
    """Inherits from Rule. Picks the robot closest to the task's location."""


# --- manager
import heapq
import itertools


class TaskManager:
    def __init__(self, rule=None):
        """Choose robots with the given rule, or Nearest() if none is given."""

    def add_robot(self, robot):
        """Store the robot by its id."""

    def add_task(self, task):
        """Store the task by its id, and queue it by priority."""

    def get_robot(self, robot_id):
        """Return the robot, or None if the id is unknown."""

    def next_task(self):
        """Remove and return the most urgent task, or None. Ties go in the order added."""

    def assign_next(self):
        """Give the most urgent task to an idle robot chosen by the rule.

        Return (robot_id, task_id), or None if there's no task or no idle robot.
        In that case, the task stays queued.
        """

    def subscribe(self, observer):
        """Register an observer."""

    def complete(self, robot_id):
        """Move the robot to its task's location, free it, and call
        update(task_id) on every observer."""


# --- main
class Logger:
    def update(self, task_id):
        print("done:", task_id)


manager = TaskManager()
manager.subscribe(Logger())
manager.add_robot(Robot("R1", (0, 0)))
manager.add_robot(Robot("R2", (9, 9)))
manager.add_task(Task("T1", 5, (8, 8)))

print(manager.assign_next())     # ('R2', 'T1')
manager.complete("R2")           # done: T1
print(manager.get_robot("R2"))   # Robot(id='R2', pos=(8, 8), task=None)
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

def test_2_get_robot_by_id():
    m = TaskManager()
    r = Robot("R1", (0, 0))
    m.add_robot(r)
    assert m.get_robot("R1") is r
    assert m.get_robot("R9") is None

def test_2_managers_are_independent():
    a, b = TaskManager(), TaskManager()
    a.add_robot(Robot("R1", (0, 0)))
    assert b.get_robot("R1") is None

def test_3_most_urgent_task_first():
    m = TaskManager()
    m.add_task(Task("low", 1, (0, 0)))
    m.add_task(Task("high", 9, (0, 0)))
    m.add_task(Task("mid", 5, (0, 0)))
    assert [m.next_task().id for _ in range(3)] == ["high", "mid", "low"]
    assert m.next_task() is None

def test_3_ties_keep_insertion_order():
    m = TaskManager()
    for t in ["A", "B", "C"]:
        m.add_task(Task(t, 3, (0, 0)))
    assert [m.next_task().id for _ in range(3)] == ["A", "B", "C"]

def test_4_nearest_is_a_rule():
    assert isinstance(Nearest(), Rule)

def test_4_nearest_idle_robot_gets_the_task():
    m = TaskManager()
    m.add_robot(Robot("R1", (0, 0)))
    m.add_robot(Robot("R2", (9, 9)))
    m.add_task(Task("T1", 5, (8, 8)))
    assert m.assign_next() == ("R2", "T1")
    assert m.get_robot("R2").task == "T1"

def test_4_no_idle_robot_keeps_the_task():
    m = TaskManager()
    m.add_task(Task("T1", 5, (0, 0)))
    assert m.assign_next() is None
    m.add_robot(Robot("R1", (0, 0)))
    assert m.assign_next() == ("R1", "T1")

def test_4_any_rule_plugs_in():
    class First(Rule):
        def pick(self, robots, task):
            return robots[0]
    m = TaskManager(First())
    m.add_robot(Robot("R1", (0, 0)))
    m.add_robot(Robot("R2", (5, 5)))
    m.add_task(Task("T1", 5, (5, 5)))
    assert m.assign_next() == ("R1", "T1")

def test_5_complete_moves_robot_and_frees_it():
    m = TaskManager()
    m.add_robot(Robot("R1", (0, 0)))
    m.add_task(Task("T1", 5, (3, 4)))
    m.assign_next()
    m.complete("R1")
    r = m.get_robot("R1")
    assert (r.pos, r.task) == ((3, 4), None)

def test_5_observers_are_notified():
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
        self.robots = {}
        self.tasks = {}
        self.queue = []
        self.counter = itertools.count()
        self.rule = rule if rule is not None else Nearest()
        self.observers = []

    def add_robot(self, robot):
        self.robots[robot.id] = robot

    def add_task(self, task):
        self.tasks[task.id] = task
        heapq.heappush(self.queue, (-task.priority, next(self.counter), task.id))

    def get_robot(self, robot_id):
        return self.robots.get(robot_id)

    def next_task(self):
        if not self.queue:
            return None
        _, _, task_id = heapq.heappop(self.queue)
        return self.tasks[task_id]

    def assign_next(self):
        idle = [r for r in self.robots.values() if r.task is None]
        if not idle or not self.queue:
            return None
        task = self.next_task()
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
class Logger:
    def update(self, task_id):
        print("done:", task_id)


manager = TaskManager()
manager.subscribe(Logger())
manager.add_robot(Robot("R1", (0, 0)))
manager.add_robot(Robot("R2", (9, 9)))
manager.add_task(Task("T1", 5, (8, 8)))

print(manager.assign_next())
manager.complete("R2")
print(manager.get_robot("R2"))
@@ hint
Work in this order. The checks use the same numbers.

**1. Models**

- `Robot` stores `id`, `pos` and `task`, where `task` defaults to `None`.
- `Task` stores `id`, `priority` and `location`.

**2. Storage**

- Keep robots and tasks in two dicts, keyed by ID.
- `get_robot` should return `None` for an unknown ID instead of raising an error. Which dict method does that?

**3. Priority**

- Keep the tasks in a heap. `heapq` pops the smallest item first, so store the priority in a way that puts the highest first.
- To keep equal priorities in the order they were added, add a counter as a tie-breaker.

**4. Assigning**

- `Nearest` inherits from `Rule`, and its `pick` returns the robot with the smallest `math.dist` to the task.
- `TaskManager` uses the rule it's given, or `Nearest()` by default.
- `assign_next` only considers idle robots. Check that there's a task **and** an idle robot before taking a task off the heap.

**5. Completing**

- Keep a list of observers.
- `complete` looks up the robot's task, moves the robot there, makes it idle, then notifies every observer.
@@ followup
<details><summary>Why push <code>next(counter)</code> between the priority and the task ID?</summary>

Tuples compare left to right. When priorities tie, the counter decides, so tasks added first come out first.
</details>

<details><summary>How fast is <code>assign_next()</code> with 1,000 robots?</summary>

Popping the task is O(log n), but finding idle robots scans all of them: O(r). Keeping idle robots in a set would avoid the scan.
</details>

<details><summary>How would you stop robots with a low battery from being chosen?</summary>

Write a new rule, for example `NearestCharged(Rule)`, that skips robots below a battery level, and pass it in: `TaskManager(NearestCharged())`. `TaskManager` itself doesn't change.
</details>
```
