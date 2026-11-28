# Build a system: warehouse task manager

Today you combine days 1–3 into the kind of system you'll be asked to build in a 45–90 minute live-coding round. You'll build it **step by step with checks after each step**, then build it again **from scratch against a timer**. The second build is what makes it stick.

## Today at a glance

| Step | You build | Uses |
|---|---|---|
| 1 | `Status`, `Task`, `Robot` | `Enum`, classes, `@property` (Day 2) |
| 2 | `TaskManager` storage | `dict` by ID, duplicate checks (Day 1) |
| 3 | Priority queue of tasks | `heapq`, `-priority`, tie counter (Day 1) |
| 4 | Closest idle robot | `min(key=...)`, `math.dist` |
| 5 | `assign_next()` and `complete()` | State changes, edge cases |
| 6 | Everything again, from scratch | Timed, 45 minutes |
| + | Cancel, stats, battery | Extending without breaking (Day 3) |

## The spec

> A warehouse has robots and tasks.
> - Each robot has an ID and a position `(x, y)`. Each task has an ID, a priority (**higher = more urgent**) and a location.
> - The system assigns the **most urgent pending task** to the **closest idle robot**. Equal priorities are served in the order they were added.
> - When a robot completes its task, it moves to the task's location and becomes idle again.
> - Duplicate robot or task IDs are rejected with `ValueError`.

## How to approach any build question

### Six steps that work every time

1. **Clarify (2–3 min).** Restate the spec. Ask: what happens on ties, no robots, no tasks, duplicates, invalid IDs?
2. **Model the data.** List the nouns (`Robot`, `Task`) and their fields. Pick containers: what do I look up by ID? What do I need in priority order?
3. **Sketch the API.** Write method names and signatures first: `add_robot`, `add_task`, `assign_next`, `complete`.
4. **Build the simplest version that works.** Run it after every method.
5. **Handle edge cases.** Empty states, invalid input, errors with clear messages.
6. **Talk about extensions and complexity.** "With more time I would…"

### Design decisions to say out loud

| Decision | Why |
|---|---|
| `dict` of robots and tasks keyed by ID | O(1) lookup, and duplicates are easy to detect |
| `Enum` for status | No typos like `"asigned"`, and a fixed set of valid values |
| `heapq` with `(-priority, counter, task_id)` | O(log n) to get the most urgent; counter keeps FIFO ties and avoids comparing `Task` objects |
| `is_idle` as a property | One source of truth (`task is None`), so it can't get out of sync with a separate flag |
| Raise `ValueError` for invalid operations | Fail loudly instead of silently corrupting state |

## Build it step by step

Each step's starter code already contains the previous step's solution, so you can do them in any order. Press **Check** after each one.

```exercise
title: Step 1 · Status, Task and Robot
kind: build
time: 10 min
@@ prompt
Create:

- `Status`: an `Enum` with `PENDING`, `ASSIGNED`, `DONE`.
- `Task(task_id, priority, location)` with attributes `id`, `priority`, `location`, and `status` starting at `Status.PENDING`.
- `Robot(robot_id, position)` with attributes `id`, `position`, `task` (starts as `None`), and an `is_idle` **property** that is `True` when the robot has no task.
@@ starter
from enum import Enum, auto


# TODO: Status, Task, Robot


r1 = Robot("R1", (0, 0))
t1 = Task("T1", 5, (3, 4))
print(r1.id, r1.is_idle, t1.status)   # R1 True Status.PENDING
@@ tests
def test_status_members():
    assert {s.name for s in Status} == {"PENDING", "ASSIGNED", "DONE"}

def test_task_fields_and_default_status():
    t = Task("T1", 5, (3, 4))
    assert (t.id, t.priority, t.location) == ("T1", 5, (3, 4))
    assert t.status is Status.PENDING

def test_new_robot_is_idle():
    r = Robot("R1", (0, 0))
    assert (r.id, r.position, r.task) == ("R1", (0, 0), None)
    assert r.is_idle is True

def test_robot_with_task_is_busy():
    r = Robot("R1", (0, 0))
    r.task = Task("T1", 1, (1, 1))
    assert r.is_idle is False

def test_is_idle_is_a_property():
    assert isinstance(Robot.__dict__.get("is_idle"), property)
@@ solution
from enum import Enum, auto


class Status(Enum):
    PENDING = auto()
    ASSIGNED = auto()
    DONE = auto()


class Task:
    def __init__(self, task_id, priority, location):
        self.id = task_id
        self.priority = priority
        self.location = location
        self.status = Status.PENDING


class Robot:
    def __init__(self, robot_id, position):
        self.id = robot_id
        self.position = position
        self.task = None

    @property
    def is_idle(self):
        return self.task is None


r1 = Robot("R1", (0, 0))
t1 = Task("T1", 5, (3, 4))
print(r1.id, r1.is_idle, t1.status)
```

```exercise
title: Step 2 · TaskManager storage
kind: build
time: 8 min
@@ prompt
`TaskManager` keeps robots and tasks in dicts keyed by ID. Implement `add_robot(robot)` and `add_task(task)`. Each raises `ValueError` if the ID already exists, and leaves the original object in place.
@@ starter
from enum import Enum, auto


class Status(Enum):
    PENDING = auto()
    ASSIGNED = auto()
    DONE = auto()


class Task:
    def __init__(self, task_id, priority, location):
        self.id = task_id
        self.priority = priority
        self.location = location
        self.status = Status.PENDING


class Robot:
    def __init__(self, robot_id, position):
        self.id = robot_id
        self.position = position
        self.task = None

    @property
    def is_idle(self):
        return self.task is None


class TaskManager:
    def __init__(self):
        self.robots = {}   # id -> Robot
        self.tasks = {}    # id -> Task

    def add_robot(self, robot):
        pass

    def add_task(self, task):
        pass


m = TaskManager()
m.add_robot(Robot("R1", (0, 0)))
m.add_task(Task("T1", 5, (3, 4)))
print(m.robots["R1"].position, m.tasks["T1"].priority)   # (0, 0) 5
@@ tests
def test_add_and_lookup():
    m = TaskManager()
    r, t = Robot("R1", (0, 0)), Task("T1", 5, (3, 4))
    m.add_robot(r)
    m.add_task(t)
    assert m.robots["R1"] is r and m.tasks["T1"] is t

def test_duplicate_robot_rejected():
    m = TaskManager()
    first = Robot("R1", (0, 0))
    m.add_robot(first)
    with raises(ValueError):
        m.add_robot(Robot("R1", (9, 9)))
    assert m.robots["R1"] is first

def test_duplicate_task_rejected():
    m = TaskManager()
    m.add_task(Task("T1", 1, (0, 0)))
    with raises(ValueError):
        m.add_task(Task("T1", 9, (1, 1)))
    assert m.tasks["T1"].priority == 1

def test_managers_are_independent():
    a, b = TaskManager(), TaskManager()
    a.add_robot(Robot("R1", (0, 0)))
    assert b.robots == {}
@@ solution
from enum import Enum, auto


class Status(Enum):
    PENDING = auto()
    ASSIGNED = auto()
    DONE = auto()


class Task:
    def __init__(self, task_id, priority, location):
        self.id = task_id
        self.priority = priority
        self.location = location
        self.status = Status.PENDING


class Robot:
    def __init__(self, robot_id, position):
        self.id = robot_id
        self.position = position
        self.task = None

    @property
    def is_idle(self):
        return self.task is None


class TaskManager:
    def __init__(self):
        self.robots = {}
        self.tasks = {}

    def add_robot(self, robot):
        if robot.id in self.robots:
            raise ValueError(f"duplicate robot id {robot.id!r}")
        self.robots[robot.id] = robot

    def add_task(self, task):
        if task.id in self.tasks:
            raise ValueError(f"duplicate task id {task.id!r}")
        self.tasks[task.id] = task


m = TaskManager()
m.add_robot(Robot("R1", (0, 0)))
m.add_task(Task("T1", 5, (3, 4)))
print(m.robots["R1"].position, m.tasks["T1"].priority)
```

```exercise
title: Step 3 · Priority queue of tasks
kind: build
time: 12 min
@@ prompt
Make `add_task` also push the task onto a heap, then implement `next_task()`:

- It removes and returns the most urgent **pending** `Task` (highest priority; ties go to the task added first).
- It returns `None` when nothing is pending.
- It skips tasks that are no longer `PENDING` (this will matter for cancellation later).

Store heap entries as `(-priority, counter, task_id)`.
@@ starter
import heapq
import itertools
from enum import Enum, auto


class Status(Enum):
    PENDING = auto()
    ASSIGNED = auto()
    DONE = auto()


class Task:
    def __init__(self, task_id, priority, location):
        self.id = task_id
        self.priority = priority
        self.location = location
        self.status = Status.PENDING


class Robot:
    def __init__(self, robot_id, position):
        self.id = robot_id
        self.position = position
        self.task = None

    @property
    def is_idle(self):
        return self.task is None


class TaskManager:
    def __init__(self):
        self.robots = {}
        self.tasks = {}
        # TODO: a heap and a counter

    def add_robot(self, robot):
        if robot.id in self.robots:
            raise ValueError(f"duplicate robot id {robot.id!r}")
        self.robots[robot.id] = robot

    def add_task(self, task):
        if task.id in self.tasks:
            raise ValueError(f"duplicate task id {task.id!r}")
        self.tasks[task.id] = task
        # TODO: push onto the heap

    def next_task(self):
        pass


m = TaskManager()
for t in [Task("T1", 5, (0, 0)), Task("T2", 10, (1, 1)), Task("T3", 5, (2, 2))]:
    m.add_task(t)
print([m.next_task().id for _ in range(3)])   # ['T2', 'T1', 'T3']
@@ tests
def test_highest_priority_first_and_fifo_ties():
    m = TaskManager()
    for t in [Task("T1", 5, (0, 0)), Task("T2", 10, (1, 1)), Task("T3", 5, (2, 2))]:
        m.add_task(t)
    assert [m.next_task().id for _ in range(3)] == ["T2", "T1", "T3"]

def test_returns_task_objects():
    m = TaskManager()
    t = Task("T1", 1, (0, 0))
    m.add_task(t)
    assert m.next_task() is t

def test_empty_returns_none():
    m = TaskManager()
    assert m.next_task() is None
    m.add_task(Task("T1", 1, (0, 0)))
    m.next_task()
    assert m.next_task() is None

def test_skips_tasks_that_are_not_pending():
    m = TaskManager()
    m.add_task(Task("T1", 9, (0, 0)))
    m.add_task(Task("T2", 1, (0, 0)))
    m.tasks["T1"].status = Status.DONE
    assert m.next_task().id == "T2"
@@ solution
import heapq
import itertools
from enum import Enum, auto


class Status(Enum):
    PENDING = auto()
    ASSIGNED = auto()
    DONE = auto()


class Task:
    def __init__(self, task_id, priority, location):
        self.id = task_id
        self.priority = priority
        self.location = location
        self.status = Status.PENDING


class Robot:
    def __init__(self, robot_id, position):
        self.id = robot_id
        self.position = position
        self.task = None

    @property
    def is_idle(self):
        return self.task is None


class TaskManager:
    def __init__(self):
        self.robots = {}
        self.tasks = {}
        self._queue = []
        self._counter = itertools.count()

    def add_robot(self, robot):
        if robot.id in self.robots:
            raise ValueError(f"duplicate robot id {robot.id!r}")
        self.robots[robot.id] = robot

    def add_task(self, task):
        if task.id in self.tasks:
            raise ValueError(f"duplicate task id {task.id!r}")
        self.tasks[task.id] = task
        heapq.heappush(self._queue, (-task.priority, next(self._counter), task.id))

    def next_task(self):
        while self._queue:
            _, _, task_id = heapq.heappop(self._queue)
            task = self.tasks[task_id]
            if task.status is Status.PENDING:
                return task
        return None


m = TaskManager()
for t in [Task("T1", 5, (0, 0)), Task("T2", 10, (1, 1)), Task("T3", 5, (2, 2))]:
    m.add_task(t)
print([m.next_task().id for _ in range(3)])
```

```exercise
title: Step 4 · Closest idle robot
kind: build
time: 8 min
@@ prompt
Implement `closest_idle_robot(location)`: return the idle `Robot` nearest to `location` by straight-line distance (`math.dist`), or `None` if no robot is idle. Busy robots are ignored, even if they're closer.
@@ starter
import heapq
import itertools
import math
from enum import Enum, auto


class Status(Enum):
    PENDING = auto()
    ASSIGNED = auto()
    DONE = auto()


class Task:
    def __init__(self, task_id, priority, location):
        self.id = task_id
        self.priority = priority
        self.location = location
        self.status = Status.PENDING


class Robot:
    def __init__(self, robot_id, position):
        self.id = robot_id
        self.position = position
        self.task = None

    @property
    def is_idle(self):
        return self.task is None


class TaskManager:
    def __init__(self):
        self.robots = {}
        self.tasks = {}
        self._queue = []
        self._counter = itertools.count()

    def add_robot(self, robot):
        if robot.id in self.robots:
            raise ValueError(f"duplicate robot id {robot.id!r}")
        self.robots[robot.id] = robot

    def add_task(self, task):
        if task.id in self.tasks:
            raise ValueError(f"duplicate task id {task.id!r}")
        self.tasks[task.id] = task
        heapq.heappush(self._queue, (-task.priority, next(self._counter), task.id))

    def next_task(self):
        while self._queue:
            _, _, task_id = heapq.heappop(self._queue)
            task = self.tasks[task_id]
            if task.status is Status.PENDING:
                return task
        return None

    def closest_idle_robot(self, location):
        pass


m = TaskManager()
m.add_robot(Robot("R1", (0, 0)))
m.add_robot(Robot("R2", (5, 5)))
print(m.closest_idle_robot((4, 4)).id)   # R2
@@ tests
def make():
    m = TaskManager()
    for rid, pos in [("R1", (0, 0)), ("R2", (5, 5)), ("R3", (10, 10))]:
        m.add_robot(Robot(rid, pos))
    return m

def test_picks_nearest():
    assert make().closest_idle_robot((4, 4)).id == "R2"

def test_ignores_busy_robots():
    m = make()
    m.robots["R1"].task = Task("X", 1, (0, 0))
    assert m.closest_idle_robot((1, 1)).id == "R2"

def test_none_when_all_busy():
    m = make()
    for r in m.robots.values():
        r.task = Task("X", 1, (0, 0))
    assert m.closest_idle_robot((1, 1)) is None

def test_none_without_robots():
    assert TaskManager().closest_idle_robot((0, 0)) is None
@@ solution
import heapq
import itertools
import math
from enum import Enum, auto


class Status(Enum):
    PENDING = auto()
    ASSIGNED = auto()
    DONE = auto()


class Task:
    def __init__(self, task_id, priority, location):
        self.id = task_id
        self.priority = priority
        self.location = location
        self.status = Status.PENDING


class Robot:
    def __init__(self, robot_id, position):
        self.id = robot_id
        self.position = position
        self.task = None

    @property
    def is_idle(self):
        return self.task is None


class TaskManager:
    def __init__(self):
        self.robots = {}
        self.tasks = {}
        self._queue = []
        self._counter = itertools.count()

    def add_robot(self, robot):
        if robot.id in self.robots:
            raise ValueError(f"duplicate robot id {robot.id!r}")
        self.robots[robot.id] = robot

    def add_task(self, task):
        if task.id in self.tasks:
            raise ValueError(f"duplicate task id {task.id!r}")
        self.tasks[task.id] = task
        heapq.heappush(self._queue, (-task.priority, next(self._counter), task.id))

    def next_task(self):
        while self._queue:
            _, _, task_id = heapq.heappop(self._queue)
            task = self.tasks[task_id]
            if task.status is Status.PENDING:
                return task
        return None

    def closest_idle_robot(self, location):
        idle = [r for r in self.robots.values() if r.is_idle]
        if not idle:
            return None
        return min(idle, key=lambda r: math.dist(r.position, location))


m = TaskManager()
m.add_robot(Robot("R1", (0, 0)))
m.add_robot(Robot("R2", (5, 5)))
print(m.closest_idle_robot((4, 4)).id)
```

```exercise
title: Step 5 · assign_next and complete
kind: build
time: 15 min
@@ prompt
Finish the manager:

- `assign_next()`: give the most urgent pending task to the closest idle robot. Set `robot.task`, mark the task `ASSIGNED`, and return `(robot_id, task_id)`. Return `None` if there's no idle robot **or** no pending task. If there's no idle robot, the task must **stay in the queue** (don't pop it first!).
- `complete(robot_id)`: mark the robot's task `DONE`, move the robot to the task's location, make it idle, and return the task. Raise `ValueError` if the robot has no task.
@@ starter
import heapq
import itertools
import math
from enum import Enum, auto


class Status(Enum):
    PENDING = auto()
    ASSIGNED = auto()
    DONE = auto()


class Task:
    def __init__(self, task_id, priority, location):
        self.id = task_id
        self.priority = priority
        self.location = location
        self.status = Status.PENDING


class Robot:
    def __init__(self, robot_id, position):
        self.id = robot_id
        self.position = position
        self.task = None

    @property
    def is_idle(self):
        return self.task is None


class TaskManager:
    def __init__(self):
        self.robots = {}
        self.tasks = {}
        self._queue = []
        self._counter = itertools.count()

    def add_robot(self, robot):
        if robot.id in self.robots:
            raise ValueError(f"duplicate robot id {robot.id!r}")
        self.robots[robot.id] = robot

    def add_task(self, task):
        if task.id in self.tasks:
            raise ValueError(f"duplicate task id {task.id!r}")
        self.tasks[task.id] = task
        heapq.heappush(self._queue, (-task.priority, next(self._counter), task.id))

    def next_task(self):
        while self._queue:
            _, _, task_id = heapq.heappop(self._queue)
            task = self.tasks[task_id]
            if task.status is Status.PENDING:
                return task
        return None

    def closest_idle_robot(self, location):
        idle = [r for r in self.robots.values() if r.is_idle]
        if not idle:
            return None
        return min(idle, key=lambda r: math.dist(r.position, location))

    def assign_next(self):
        pass

    def complete(self, robot_id):
        pass


m = TaskManager()
m.add_robot(Robot("R1", (0, 0)))
m.add_robot(Robot("R2", (5, 5)))
m.add_task(Task("T1", 10, (4, 4)))
print(m.assign_next())   # ('R2', 'T1')
@@ tests
def make():
    m = TaskManager()
    m.add_robot(Robot("R1", (0, 0)))
    m.add_robot(Robot("R2", (5, 5)))
    return m

def test_assigns_urgent_task_to_closest_robot():
    m = make()
    m.add_task(Task("T1", 1, (0, 1)))
    m.add_task(Task("T2", 10, (4, 4)))
    assert m.assign_next() == ("R2", "T2")
    assert m.robots["R2"].task is m.tasks["T2"]
    assert m.tasks["T2"].status is Status.ASSIGNED

def test_no_tasks_returns_none():
    assert make().assign_next() is None

def test_no_idle_robot_keeps_task_queued():
    m = TaskManager()
    m.add_robot(Robot("R1", (0, 0)))
    m.add_task(Task("T1", 5, (1, 1)))
    m.add_task(Task("T2", 9, (1, 1)))
    assert m.assign_next() == ("R1", "T2")
    assert m.assign_next() is None
    m.complete("R1")
    assert m.assign_next() == ("R1", "T1")

def test_complete_moves_robot_and_frees_it():
    m = make()
    m.add_task(Task("T1", 5, (4, 4)))
    m.assign_next()
    task = m.complete("R2")
    assert task.id == "T1" and task.status is Status.DONE
    assert m.robots["R2"].position == (4, 4)
    assert m.robots["R2"].is_idle

def test_complete_idle_robot_raises():
    with raises(ValueError):
        make().complete("R1")

def test_full_flow():
    m = make()
    for t in [Task("A", 5, (0, 0)), Task("B", 5, (5, 5)), Task("C", 1, (9, 9))]:
        m.add_task(t)
    assert m.assign_next() == ("R1", "A")
    assert m.assign_next() == ("R2", "B")
    assert m.assign_next() is None
    m.complete("R2")
    assert m.assign_next() == ("R2", "C")
@@ solution
import heapq
import itertools
import math
from enum import Enum, auto


class Status(Enum):
    PENDING = auto()
    ASSIGNED = auto()
    DONE = auto()


class Task:
    def __init__(self, task_id, priority, location):
        self.id = task_id
        self.priority = priority
        self.location = location
        self.status = Status.PENDING


class Robot:
    def __init__(self, robot_id, position):
        self.id = robot_id
        self.position = position
        self.task = None

    @property
    def is_idle(self):
        return self.task is None


class TaskManager:
    def __init__(self):
        self.robots = {}
        self.tasks = {}
        self._queue = []
        self._counter = itertools.count()

    def add_robot(self, robot):
        if robot.id in self.robots:
            raise ValueError(f"duplicate robot id {robot.id!r}")
        self.robots[robot.id] = robot

    def add_task(self, task):
        if task.id in self.tasks:
            raise ValueError(f"duplicate task id {task.id!r}")
        self.tasks[task.id] = task
        heapq.heappush(self._queue, (-task.priority, next(self._counter), task.id))

    def next_task(self):
        while self._queue:
            _, _, task_id = heapq.heappop(self._queue)
            task = self.tasks[task_id]
            if task.status is Status.PENDING:
                return task
        return None

    def closest_idle_robot(self, location):
        idle = [r for r in self.robots.values() if r.is_idle]
        if not idle:
            return None
        return min(idle, key=lambda r: math.dist(r.position, location))

    def assign_next(self):
        if not any(r.is_idle for r in self.robots.values()):
            return None                      # check BEFORE popping a task
        task = self.next_task()
        if task is None:
            return None
        robot = self.closest_idle_robot(task.location)
        robot.task = task
        task.status = Status.ASSIGNED
        return robot.id, task.id

    def complete(self, robot_id):
        robot = self.robots[robot_id]
        if robot.task is None:
            raise ValueError(f"robot {robot_id!r} has no task")
        task = robot.task
        task.status = Status.DONE
        robot.position = task.location
        robot.task = None
        return task


m = TaskManager()
m.add_robot(Robot("R1", (0, 0)))
m.add_robot(Robot("R2", (5, 5)))
m.add_task(Task("T1", 10, (4, 4)))
print(m.assign_next())
```

## Now build it from scratch

This is the real practice. Close the steps above, start the timer, and write the whole system from an empty file while talking out loud. The checks are the same as steps 1–5 combined.

```exercise
title: Step 6 · Full build from scratch
kind: mock
time: 45 min
timer: 45
@@ prompt
Implement `Status`, `Task`, `Robot` and `TaskManager` exactly as in the spec and steps above:

| API | Behaviour |
|---|---|
| `Robot(robot_id, position)` | `.id`, `.position`, `.task`, property `.is_idle` |
| `Task(task_id, priority, location)` | `.id`, `.priority`, `.location`, `.status` (`Status.PENDING`) |
| `add_robot(robot)` / `add_task(task)` | `ValueError` on duplicate IDs |
| `assign_next()` | `(robot_id, task_id)` or `None` |
| `complete(robot_id)` | Returns the task; `ValueError` if the robot has no task |

Clarify, model, sketch the API, build, test, summarise. Don't peek at the steps.
@@ starter
# Warehouse task manager, built from scratch.
# Robots: id, position. Tasks: id, priority (higher = urgent), location.
# assign_next(): most urgent pending task -> closest idle robot (FIFO on ties).
# complete(robot_id): task DONE, robot moves to the task location and is idle.
@@ tests
def make():
    m = TaskManager()
    m.add_robot(Robot("R1", (0, 0)))
    m.add_robot(Robot("R2", (5, 5)))
    return m

def test_models():
    r, t = Robot("R1", (0, 0)), Task("T1", 5, (3, 4))
    assert r.is_idle and r.task is None
    assert t.status is Status.PENDING and t.location == (3, 4)

def test_duplicates_rejected():
    m = make()
    with raises(ValueError):
        m.add_robot(Robot("R1", (1, 1)))
    m.add_task(Task("T1", 1, (0, 0)))
    with raises(ValueError):
        m.add_task(Task("T1", 2, (0, 0)))

def test_priority_then_fifo():
    m = TaskManager()
    m.add_robot(Robot("R1", (0, 0)))
    for t in [Task("T1", 5, (0, 0)), Task("T2", 10, (0, 0)), Task("T3", 5, (0, 0))]:
        m.add_task(t)
    order = []
    for _ in range(3):
        order.append(m.assign_next()[1])
        m.complete("R1")
    assert order == ["T2", "T1", "T3"]

def test_closest_idle_robot_wins():
    m = make()
    m.add_task(Task("T1", 1, (4, 4)))
    assert m.assign_next() == ("R2", "T1")

def test_no_idle_robot_keeps_task_queued():
    m = TaskManager()
    m.add_robot(Robot("R1", (0, 0)))
    m.add_task(Task("T1", 5, (1, 1)))
    m.add_task(Task("T2", 9, (1, 1)))
    m.assign_next()
    assert m.assign_next() is None
    m.complete("R1")
    assert m.assign_next() == ("R1", "T1")

def test_no_tasks_returns_none():
    assert make().assign_next() is None

def test_complete():
    m = make()
    m.add_task(Task("T1", 5, (4, 4)))
    m.assign_next()
    task = m.complete("R2")
    assert task.status is Status.DONE and m.robots["R2"].position == (4, 4) and m.robots["R2"].is_idle
    with raises(ValueError):
        m.complete("R2")
@@ solution
import heapq
import itertools
import math
from enum import Enum, auto


class Status(Enum):
    PENDING = auto()
    ASSIGNED = auto()
    DONE = auto()


class Task:
    def __init__(self, task_id, priority, location):
        self.id = task_id
        self.priority = priority
        self.location = location
        self.status = Status.PENDING


class Robot:
    def __init__(self, robot_id, position):
        self.id = robot_id
        self.position = position
        self.task = None

    @property
    def is_idle(self):
        return self.task is None


class TaskManager:
    def __init__(self):
        self.robots = {}
        self.tasks = {}
        self._queue = []
        self._counter = itertools.count()

    def add_robot(self, robot):
        if robot.id in self.robots:
            raise ValueError(f"duplicate robot id {robot.id!r}")
        self.robots[robot.id] = robot

    def add_task(self, task):
        if task.id in self.tasks:
            raise ValueError(f"duplicate task id {task.id!r}")
        self.tasks[task.id] = task
        heapq.heappush(self._queue, (-task.priority, next(self._counter), task.id))

    def next_task(self):
        while self._queue:
            _, _, task_id = heapq.heappop(self._queue)
            task = self.tasks[task_id]
            if task.status is Status.PENDING:
                return task
        return None

    def closest_idle_robot(self, location):
        idle = [r for r in self.robots.values() if r.is_idle]
        return min(idle, key=lambda r: math.dist(r.position, location), default=None)

    def assign_next(self):
        if not any(r.is_idle for r in self.robots.values()):
            return None
        task = self.next_task()
        if task is None:
            return None
        robot = self.closest_idle_robot(task.location)
        robot.task = task
        task.status = Status.ASSIGNED
        return robot.id, task.id

    def complete(self, robot_id):
        robot = self.robots[robot_id]
        if robot.task is None:
            raise ValueError(f"robot {robot_id!r} has no task")
        task = robot.task
        task.status = Status.DONE
        robot.position = task.location
        robot.task = None
        return task
```

## Extend it

Interviewers almost always end with "now add…". The skill being tested: **extend without breaking what works**.

```exercise
title: Extension · cancel, stats and battery
kind: build
time: 25 min
@@ prompt
Starting from the finished system, add:

1. `Status.CANCELLED` and `cancel(task_id)`: only a **pending** task can be cancelled (otherwise `ValueError`). A cancelled task is never assigned. Hint: `next_task` already skips non-pending tasks, which is called *lazy deletion*.
2. `stats()`: returns a dict of counts for **every** status, keyed by lowercase name: `{"pending": 1, "assigned": 0, "done": 2, "cancelled": 1}`.
3. Battery: `Robot(robot_id, position, battery=100)`. A robot with `battery < 20` is not available for assignment. `complete()` drains `0.5` battery per metre travelled to the task.
@@ starter
import heapq
import itertools
import math
from enum import Enum, auto


class Status(Enum):
    PENDING = auto()
    ASSIGNED = auto()
    DONE = auto()


class Task:
    def __init__(self, task_id, priority, location):
        self.id = task_id
        self.priority = priority
        self.location = location
        self.status = Status.PENDING


class Robot:
    def __init__(self, robot_id, position):
        self.id = robot_id
        self.position = position
        self.task = None

    @property
    def is_idle(self):
        return self.task is None


class TaskManager:
    def __init__(self):
        self.robots = {}
        self.tasks = {}
        self._queue = []
        self._counter = itertools.count()

    def add_robot(self, robot):
        if robot.id in self.robots:
            raise ValueError(f"duplicate robot id {robot.id!r}")
        self.robots[robot.id] = robot

    def add_task(self, task):
        if task.id in self.tasks:
            raise ValueError(f"duplicate task id {task.id!r}")
        self.tasks[task.id] = task
        heapq.heappush(self._queue, (-task.priority, next(self._counter), task.id))

    def next_task(self):
        while self._queue:
            _, _, task_id = heapq.heappop(self._queue)
            task = self.tasks[task_id]
            if task.status is Status.PENDING:
                return task
        return None

    def closest_idle_robot(self, location):
        idle = [r for r in self.robots.values() if r.is_idle]
        return min(idle, key=lambda r: math.dist(r.position, location), default=None)

    def assign_next(self):
        if not any(r.is_idle for r in self.robots.values()):
            return None
        task = self.next_task()
        if task is None:
            return None
        robot = self.closest_idle_robot(task.location)
        robot.task = task
        task.status = Status.ASSIGNED
        return robot.id, task.id

    def complete(self, robot_id):
        robot = self.robots[robot_id]
        if robot.task is None:
            raise ValueError(f"robot {robot_id!r} has no task")
        task = robot.task
        task.status = Status.DONE
        robot.position = task.location
        robot.task = None
        return task
@@ tests
def test_cancelled_task_is_never_assigned():
    m = TaskManager()
    m.add_robot(Robot("R1", (0, 0)))
    m.add_task(Task("T1", 9, (0, 0)))
    m.add_task(Task("T2", 1, (0, 0)))
    m.cancel("T1")
    assert m.tasks["T1"].status is Status.CANCELLED
    assert m.assign_next() == ("R1", "T2")

def test_only_pending_tasks_can_be_cancelled():
    m = TaskManager()
    m.add_robot(Robot("R1", (0, 0)))
    m.add_task(Task("T1", 1, (0, 0)))
    m.assign_next()
    with raises(ValueError):
        m.cancel("T1")

def test_stats_counts_every_status():
    m = TaskManager()
    m.add_robot(Robot("R1", (0, 0)))
    for i in range(4):
        m.add_task(Task(f"T{i}", i, (0, 0)))
    m.cancel("T0")
    m.assign_next()
    m.complete("R1")
    m.assign_next()
    assert m.stats() == {"pending": 1, "assigned": 1, "done": 1, "cancelled": 1}

def test_low_battery_robot_is_not_assigned():
    m = TaskManager()
    m.add_robot(Robot("weak", (0, 0), battery=10))
    m.add_robot(Robot("strong", (9, 9), battery=90))
    m.add_task(Task("T1", 1, (0, 1)))
    assert m.assign_next() == ("strong", "T1")

def test_no_available_robot_keeps_task():
    m = TaskManager()
    m.add_robot(Robot("weak", (0, 0), battery=5))
    m.add_task(Task("T1", 1, (0, 1)))
    assert m.assign_next() is None
    assert m.tasks["T1"].status is Status.PENDING

def test_complete_drains_battery_by_distance():
    m = TaskManager()
    m.add_robot(Robot("R1", (0, 0), battery=100))
    m.add_task(Task("T1", 1, (6, 8)))
    m.assign_next()
    m.complete("R1")
    assert m.robots["R1"].battery == 95.0

def test_default_battery_is_full():
    assert Robot("R1", (0, 0)).battery == 100
@@ solution
import heapq
import itertools
import math
from enum import Enum, auto

MIN_BATTERY = 20
DRAIN_PER_METRE = 0.5


class Status(Enum):
    PENDING = auto()
    ASSIGNED = auto()
    DONE = auto()
    CANCELLED = auto()


class Task:
    def __init__(self, task_id, priority, location):
        self.id = task_id
        self.priority = priority
        self.location = location
        self.status = Status.PENDING


class Robot:
    def __init__(self, robot_id, position, battery=100):
        self.id = robot_id
        self.position = position
        self.battery = battery
        self.task = None

    @property
    def is_idle(self):
        return self.task is None

    @property
    def is_available(self):
        return self.is_idle and self.battery >= MIN_BATTERY


class TaskManager:
    def __init__(self):
        self.robots = {}
        self.tasks = {}
        self._queue = []
        self._counter = itertools.count()

    def add_robot(self, robot):
        if robot.id in self.robots:
            raise ValueError(f"duplicate robot id {robot.id!r}")
        self.robots[robot.id] = robot

    def add_task(self, task):
        if task.id in self.tasks:
            raise ValueError(f"duplicate task id {task.id!r}")
        self.tasks[task.id] = task
        heapq.heappush(self._queue, (-task.priority, next(self._counter), task.id))

    def cancel(self, task_id):
        task = self.tasks[task_id]
        if task.status is not Status.PENDING:
            raise ValueError(f"only pending tasks can be cancelled ({task.status.name})")
        task.status = Status.CANCELLED          # stays in the heap; next_task skips it

    def stats(self):
        counts = {s.name.lower(): 0 for s in Status}
        for task in self.tasks.values():
            counts[task.status.name.lower()] += 1
        return counts

    def next_task(self):
        while self._queue:
            _, _, task_id = heapq.heappop(self._queue)
            task = self.tasks[task_id]
            if task.status is Status.PENDING:
                return task
        return None

    def closest_available_robot(self, location):
        available = [r for r in self.robots.values() if r.is_available]
        return min(available, key=lambda r: math.dist(r.position, location), default=None)

    def assign_next(self):
        if not any(r.is_available for r in self.robots.values()):
            return None
        task = self.next_task()
        if task is None:
            return None
        robot = self.closest_available_robot(task.location)
        robot.task = task
        task.status = Status.ASSIGNED
        return robot.id, task.id

    def complete(self, robot_id):
        robot = self.robots[robot_id]
        if robot.task is None:
            raise ValueError(f"robot {robot_id!r} has no task")
        task = robot.task
        robot.battery -= math.dist(robot.position, task.location) * DRAIN_PER_METRE
        task.status = Status.DONE
        robot.position = task.location
        robot.task = None
        return task
```

## Complexity and follow-up questions

Let **R** be the number of robots and **T** the number of tasks.

| Operation | Time |
|---|---|
| `add_robot` | O(1) |
| `add_task` | O(log T) |
| `assign_next` | O(R + log T), scanning robots plus a heap pop |
| `complete` | O(1) |

<details><summary>"What if there are 10,000 robots?"</summary>

Scanning every robot is O(R) per assignment. Keep a separate set of idle robot IDs so you don't scan busy ones. For "closest", use a spatial index (grid buckets or a k-d tree) so you only check nearby cells.
</details>

<details><summary>"How would you make sure two robots never get the same task?"</summary>

The heap pop is the single point of truth: a task is removed from the queue and marked `ASSIGNED` in one method. With threads, guard `assign_next` with a `threading.Lock`; across processes, use an atomic database update (`UPDATE ... WHERE status = 'pending'`) or a queue service.
</details>

<details><summary>"How would you test this?"</summary>

Unit-test each method with small fixtures: ties, empty states, duplicates, no idle robot, completing an idle robot. Then add one end-to-end scenario. Inject the distance function or assignment strategy so tests can control it.
</details>

<details><summary>"How would you support different assignment rules?"</summary>

Strategy pattern (Day 3): pass a `choose_robot(robots, task)` callable into `TaskManager.__init__`, defaulting to "closest". Nothing else changes.
</details>

## Recap

- Clarify → model → API → simplest version → edge cases → extensions.
- IDs go in dicts, priorities in a heap with `(-priority, counter, id)`, statuses in an `Enum`.
- Check for an idle robot **before** popping a task, or the task is lost.
- Cancellation via lazy deletion: mark it and skip it when popped.
