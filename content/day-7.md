# Mock interview day

Today is the real thing: five full 60-minute sessions, one per sitting, under interview conditions, easiest first. Most mocks give you an unfamiliar codebase: you read it, explain it, find and fix the bugs in priority order, test, and summarise. One (Fleet monitor) hands you a spec instead, and you design and build it from scratch. Press **Check** to run the hidden test suite, but only once you think you're done, the way you'd hand in work to an interviewer.

## Rules

- **Start the 60-minute timer** on the exercise and don't stop it.
- AI assistants **off**. Docs are fine for syntax only.
- **Talk out loud the whole time.** Record yourself if you can, then listen back.
- Don't open the solution until time is up.
- Use **Run** freely. Use **Check** when you'd say "I'm done" in a real interview.

## Timeline

| Time | What to do |
|---|---|
| 0–10 min | Read all the code. Explain what it does. Run it. |
| 10–15 min | List issues out loud, in priority order. |
| 15–45 min | Fix them one at a time. Run after each fix. |
| 45–55 min | Add tests (`assert`s at the bottom). Do the extension if time allows. |
| 55–60 min | Summarise what you changed and what you'd do next. |

## Mock interviews (60 min each)

```drill
@@ title Mock interviews
title: Mock 1 · Robot task scheduler
kind: mock
time: 60 min
timer: 60
file: scheduler.py
@@ prompt
You're given a robot task scheduler, in one file:

- `scheduler.py`: the `Task` and `Robot` data, and a `Scheduler` that gives each task, most urgent first, to the nearest idle robot that keeps at least 10% battery after the trip (each metre costs 0.5%)

**Your tasks**

1. Find, prioritize and fix the issues.
2. **Optional:** add a few quick tests for the key cases.
3. **Extension:** support a second way to pick a robot, e.g. highest battery first. Nearest stays the default.
@@ followup
<details><summary>With 10,000 tasks and 500 robots, what gets slow, and how would you fix it?</summary>

Every call re-sorts all tasks and checks every robot for every task. Keep pending tasks in a heap, track idle robots in a set, and compute each robot's trip cost once per task.
</details>

<details><summary><code>status</code> is a plain string. What can go wrong, and what would you use instead?</summary>

Typos like `"asigned"` silently break the logic. Use an `Enum`.
</details>

<details><summary>How would you make sure two robots never get the same task?</summary>

Assign in one place and change the task's status in the same step. With threads, put a lock around `assign_all()`.
</details>

<details><summary>How would you add a heavy robot that uses 1% battery per metre instead of 0.5%?</summary>

Inheritance and polymorphism: give `Robot` a `cost_per_metre()` method returning 0.5, and a `HeavyRobot(Robot)` subclass that overrides it to return 1.0. The scheduler calls `robot.cost_per_metre()` instead of a hardcoded `0.5`, so it works with any robot type without knowing which one it has.
</details>

<details><summary>How would you create different kinds of robots in one place, instead of repeating setup code everywhere?</summary>

A Factory: one function, `make_robot(kind, id, position)`, that knows how each kind is configured. Callers ask for a kind and never build robots by hand, so adding a new type is a change in one place.
</details>
@@ starter
from dataclasses import dataclass
import math


@dataclass
class Task:
    id: str
    priority: int          # 1 (low) .. 5 (urgent)
    pickup: tuple
    dropoff: tuple
    status: str = "pending"


@dataclass
class Robot:
    id: str
    position: tuple
    battery: float         # percent, 0-100
    current_task: Task = None


class Scheduler:
    def __init__(self, robots, tasks=[]):
        self.robots = {r.id: r for r in robots}     # robot id -> Robot
        self.tasks = tasks

    def add_task(self, task):
        self.tasks.append(task)

    def pending(self):
        """Pending tasks, most urgent first."""
        waiting = [t for t in self.tasks if t.status == "pending"]
        return waiting.sort(key=lambda t: t.priority, reverse=True)

    def trip_cost(self, robot, task):
        """Metres from the robot to the pickup, then to the dropoff."""
        return math.dist(robot.position, task.pickup) + math.dist(task.pickup, task.dropoff)

    def can_do(self, robot, task):
        """True if the robot keeps at least 10% battery after the trip."""
        return robot.battery - self.trip_cost(robot, task) * 0.5 > 10

    def nearest_robot(self, task):
        """The closest idle robot that can do the task, or None."""
        best = None
        for robot in self.robots.values():
            if robot.current_task is None and self.can_do(robot, task):
                if best is None or self.trip_cost(robot, task) < self.trip_cost(best, task):
                    best = robot
        return best

    def assign_all(self):
        """Give each pending task to the nearest robot. Returns [(robot_id, task_id), ...]."""
        assigned = []
        for task in self.pending():
            robot = self.nearest_robot(task)
            if robot:
                robot.current_task = task
                task.status = "assigned"
                assigned.append((robot.id, task.id))
        return assigned

    def complete(self, robot_id):
        """The robot finishes its task: battery drops and it ends at the dropoff."""
        robot = self.robots[robot_id]
        task = robot.current_task
        robot.battery -= self.trip_cost(robot, task) * 0.5
        robot.position = task.dropoff
        task.status = "done"

r1 = Robot(id="R1", position=(0, 0), battery=80)
r2 = Robot(id="R2", position=(10, 0), battery=50)
scheduler = Scheduler([r1, r2])
scheduler.add_task(Task(id="T1", priority=2, pickup=(1, 0), dropoff=(5, 0)))
scheduler.add_task(Task(id="T2", priority=5, pickup=(9, 0), dropoff=(9, 4)))

print(scheduler.assign_all())
# Expected: [('R2', 'T2'), ('R1', 'T1')]

scheduler.complete("R1")
print(r1.position, r1.battery, r1.current_task)
# Expected: (5, 0) 77.5 None
@@ tests
from enum import Enum

def status(task):
    s = task.status
    return s.value if isinstance(s, Enum) else s

def fleet():
    return Scheduler([Robot("R1", (0, 0), 80), Robot("R2", (10, 0), 50)])

def test_schedulers_do_not_share_tasks():
    a = Scheduler([])
    a.add_task(Task("T1", 1, (0, 0), (1, 0)))
    assert Scheduler([]).pending() == []

def test_pending_is_most_urgent_first():
    s = fleet()
    for tid, prio in [("A", 1), ("B", 5), ("C", 3), ("D", 5)]:
        s.add_task(Task(tid, prio, (0, 0), (1, 0)))
    assert [t.id for t in s.pending()] == ["B", "D", "C", "A"]

def test_urgent_task_gets_nearest_robot():
    s = fleet()
    s.add_task(Task("T1", 2, (1, 0), (5, 0)))
    s.add_task(Task("T2", 5, (9, 0), (9, 4)))
    assert s.assign_all() == [("R2", "T2"), ("R1", "T1")]

def test_no_idle_robots_returns_empty_list():
    s = Scheduler([Robot("R1", (0, 0), 80)])
    s.add_task(Task("T1", 1, (0, 0), (1, 0)))
    s.add_task(Task("T2", 1, (0, 0), (1, 0)))
    assert s.assign_all() == [("R1", "T1")]
    assert s.assign_all() == []

def test_low_battery_robot_is_skipped():
    s = Scheduler([Robot("weak", (0, 0), 12), Robot("strong", (50, 0), 100)])
    s.add_task(Task("T1", 1, (0, 0), (10, 0)))
    assert s.assign_all() == [("strong", "T1")]

def test_exactly_ten_percent_left_is_allowed():
    s = Scheduler([Robot("R1", (0, 0), 20)])
    s.add_task(Task("T1", 1, (0, 0), (0, 20)))
    assert s.assign_all() == [("R1", "T1")]

def test_complete_updates_robot_and_task():
    s = fleet()
    task = Task("T1", 1, (0, 0), (0, 10))
    s.add_task(task)
    s.assign_all()
    s.complete("R1")
    robot = s.robots["R1"]
    assert status(task) == "done"
    assert robot.position == (0, 10) and robot.battery == 75
    assert robot.current_task is None

def test_robot_can_take_new_work_after_complete():
    s = Scheduler([Robot("R1", (0, 0), 100)])
    s.add_task(Task("T1", 1, (0, 0), (1, 0)))
    s.add_task(Task("T2", 1, (1, 0), (2, 0)))
    s.assign_all()
    s.complete("R1")
    assert s.assign_all() == [("R1", "T2")]

def test_complete_idle_robot_raises_value_error():
    with raises(ValueError):
        fleet().complete("R1")

def test_duplicate_task_id_is_rejected():
    s = fleet()
    s.add_task(Task("T1", 1, (0, 0), (1, 0)))
    with raises(ValueError):
        s.add_task(Task("T1", 5, (0, 0), (1, 0)))


@@ solution
from dataclasses import dataclass
from enum import Enum
from typing import Optional
import heapq
import itertools
import math


class Status(str, Enum):
    PENDING = "pending"
    ASSIGNED = "assigned"
    DONE = "done"


@dataclass
class Task:
    id: str
    priority: int          # 1 (low) .. 5 (urgent)
    pickup: tuple
    dropoff: tuple
    status: Status = Status.PENDING


@dataclass
class Robot:
    id: str
    position: tuple
    battery: float         # percent, 0-100
    current_task: Optional[Task] = None


BATTERY_PER_METRE = 0.5
MIN_BATTERY_AFTER_TRIP = 10


# Extension: interchangeable assignment rules (Strategy pattern)
def nearest_robot(candidates, task, cost):
    return min(candidates, key=lambda r: cost(r, task))

def highest_battery(candidates, task, cost):
    return max(candidates, key=lambda r: r.battery)


class Scheduler:
    def __init__(self, robots, tasks=None, choose=nearest_robot):
        self.robots = {r.id: r for r in robots}
        self.tasks = {}                         # id -> Task
        self._queue = []                        # heap of (-priority, order added, task)
        self._order = itertools.count()         # tie-break: first added goes first
        self.choose = choose
        for task in tasks or []:
            self.add_task(task)

    def add_task(self, task):
        if task.id in self.tasks:
            raise ValueError(f"duplicate task id {task.id}")
        self.tasks[task.id] = task
        heapq.heappush(self._queue, (-task.priority, next(self._order), task))

    def pending(self):
        return [t for _, _, t in sorted(self._queue) if t.status == Status.PENDING]

    def trip_cost(self, robot, task):
        to_pickup = math.dist(robot.position, task.pickup)
        delivery = math.dist(task.pickup, task.dropoff)
        return to_pickup + delivery

    def can_do(self, robot, task):
        remaining = robot.battery - self.trip_cost(robot, task) * BATTERY_PER_METRE
        return remaining >= MIN_BATTERY_AFTER_TRIP

    def assign_all(self):
        assigned, waiting = [], []
        while self._queue:
            entry = heapq.heappop(self._queue)
            task = entry[2]
            if task.status != Status.PENDING:
                continue
            candidates = [r for r in self.robots.values()
                          if r.current_task is None and self.can_do(r, task)]
            if not candidates:
                waiting.append(entry)            # nobody can take it yet: keep it queued
                continue
            best = self.choose(candidates, task, self.trip_cost)
            best.current_task = task
            task.status = Status.ASSIGNED
            assigned.append((best.id, task.id))
        for entry in waiting:
            heapq.heappush(self._queue, entry)
        return assigned

    def complete(self, robot_id):
        robot = self.robots[robot_id]
        task = robot.current_task
        if task is None:
            raise ValueError(f"Robot {robot_id} has no task")
        robot.battery -= self.trip_cost(robot, task) * BATTERY_PER_METRE
        robot.position = task.dropoff
        task.status = Status.DONE
        robot.current_task = None

r1 = Robot(id="R1", position=(0, 0), battery=80)
r2 = Robot(id="R2", position=(10, 0), battery=50)
scheduler = Scheduler([r1, r2])
scheduler.add_task(Task(id="T1", priority=2, pickup=(1, 0), dropoff=(5, 0)))
scheduler.add_task(Task(id="T2", priority=5, pickup=(9, 0), dropoff=(9, 4)))

print(scheduler.assign_all())
# Expected: [('R2', 'T2'), ('R1', 'T1')]

scheduler.complete("R1")
print(r1.position, r1.battery, r1.current_task)
# Expected: (5, 0) 77.5 None
@@ notes
**Crashes**

1. `pending()` returns `None`: `list.sort()` sorts in place and returns `None`, so `assign_all` crashes. Use `sorted(...)`.
2. `complete()` crashes with `AttributeError` if the robot has no task. Raise a clear `ValueError` instead.

**Wrong results**

3. `complete()` never clears `robot.current_task`. The robot stays busy forever.
4. `can_do()` uses `> 10`, but a robot may keep *exactly* 10%. Use `>=`.

**Latent bugs**

5. `tasks=[]` is a mutable default, shared between schedulers.
6. `current_task: Task = None` should be `Optional[Task] = None` (the type hint is wrong).
7. Duplicate task ids are accepted.

**Design / clarity**

8. Status strings → `Enum` (typos like `"asigned"` silently break logic).
9. `trip_cost` is computed repeatedly in the inner loop. Compute once per robot.
10. `if robot:` → `if robot is not None:` (clearer intent).
11. Magic numbers `0.5` and `10` → named constants.

**Performance (follow-up):** a heap of `(-priority, counter, task)` replaces re-sorting every call: O(log n) per task instead of O(n log n). The counter keeps ties in the order added, and stops Python ever comparing two `Task`s.

**Extension:** pass the rule in (`choose=nearest_robot` or `choose=highest_battery`). That's the Strategy pattern.
@@@
title: Mock 2 · Charging station
kind: mock
time: 60 min
timer: 60
file: charging.py
@@ prompt
You're given a robot charging station, in one file:

- `charging.py`: puts robots on a free charger or in a queue, charges them on each `tick(minutes)`, and they leave at 100%

**Your tasks**

1. Find, prioritize and fix the issues.
2. **Optional:** add a few quick tests for the key cases.
3. **Extension:** let other code be notified when a robot finishes charging: `subscribe(callback)` calls `callback(robot_id)`.
@@ followup
<details><summary>The queue uses <code>list.pop(0)</code>. Why is that slow, and what would you use instead?</summary>

It's O(n): every remaining item shifts down one slot. `collections.deque` with `popleft()` is O(1).
</details>

<details><summary><code>wait_time</code> is a rough guess. What would make it more accurate?</summary>

Take into account the current battery of each robot ahead and how many chargers run in parallel. It's still an estimate, so say so.
</details>

<details><summary>What can go wrong if two threads call <code>request()</code> at the same time?</summary>

Both can see a free charger and both take it. Put a `threading.Lock` around the check-and-assign.
</details>
@@ starter
class ChargingStation:
    def __init__(self, num_chargers, charge_rate):
        self.num_chargers = num_chargers
        self.charge_rate = charge_rate      # percent per minute
        self.charging = {}                  # robot_id -> battery
        self.queue = []                     # (robot_id, battery), first come first served

    def request(self, robot_id, battery):
        """Put the robot on a free charger, or at the back of the queue."""
        if len(self.charging) < self.num_chargers:
            self.charging[robot_id] = battery
        else:
            self.queue.append((robot_id, battery))

    def tick(self, minutes):
        """Charge every robot; robots at 100% leave and the next in line takes the charger."""
        for robot_id in self.charging:
            self.charging[robot_id] += self.charge_rate * minutes
            if self.charging[robot_id] >= 100:
                del self.charging[robot_id]
                self._next_in_line()

    def _next_in_line(self):
        """Move the first queued robot onto a charger."""
        if self.queue:
            robot_id, battery = self.queue.pop(0)
            self.charging[robot_id] = battery

    def leave(self, robot_id):
        """The robot leaves early, from a charger or from the queue."""
        if robot_id in self.charging:
            del self.charging[robot_id]
        for i, (rid, _) in enumerate(self.queue):
            if rid == robot_id:
                del self.queue[i]

    def wait_time(self, robot_id):
        """Rough minutes until a queued robot gets a charger."""
        position = [rid for rid, _ in self.queue].index(robot_id)
        return position * (100 / self.charge_rate)

station = ChargingStation(num_chargers=1, charge_rate=20)
station.request("R1", battery=50)
station.request("R2", battery=10)     # waits: the only charger is busy

station.leave("R1")
station.tick(1)
print(station.charging, list(station.queue))
# Expected: {'R2': 30} []
@@ tests
def station(num=1, rate=20):
    return ChargingStation(num_chargers=num, charge_rate=rate)

def test_request_fills_an_empty_charger():
    s = station()
    s.request("R1", battery=50)
    assert s.charging == {"R1": 50}
    assert list(s.queue) == []

def test_request_queues_when_all_chargers_busy():
    s = station()
    s.request("R1", battery=50)
    s.request("R2", battery=10)
    assert "R2" not in s.charging
    assert list(s.queue) == [("R2", 10)]

def test_request_rejects_invalid_battery():
    s = station()
    with raises(ValueError):
        s.request("R1", battery=150)
    with raises(ValueError):
        s.request("R2", battery=-1)

def test_same_robot_cannot_request_twice():
    s = station()
    s.request("R1", battery=10)
    s.request("R2", battery=10)
    with raises(ValueError):
        s.request("R1", battery=20)
    with raises(ValueError):
        s.request("R2", battery=20)

def test_zero_charge_rate_rejected():
    with raises(ValueError):
        ChargingStation(num_chargers=1, charge_rate=0)

def test_tick_charges_by_rate_times_minutes():
    s = station(rate=10)
    s.request("R1", battery=50)
    s.tick(2)
    assert s.charging["R1"] == 70

def test_finished_robot_leaves_and_next_takes_the_charger():
    s = station(rate=100)
    s.request("R1", battery=50)
    s.request("R2", battery=0)
    s.tick(1)
    assert s.charging == {"R2": 0}

def test_leave_while_charging_frees_the_charger_for_the_queue():
    s = station(rate=10)
    s.request("R1", battery=50)
    s.request("R2", battery=0)
    s.leave("R1")
    assert s.charging == {"R2": 0}

def test_leave_while_queued_removes_from_queue():
    s = station(rate=10)
    s.request("R1", battery=50)
    s.request("R2", battery=0)
    s.leave("R2")
    assert list(s.queue) == []

def test_wait_time_unknown_robot_raises_clear_error():
    with raises(ValueError):
        station().wait_time("ghost")


def test_extension_subscribers_hear_when_a_robot_finishes():
    s = station(rate=100)
    finished = []
    s.subscribe(finished.append)
    s.request("R1", battery=50)
    s.tick(1)
    assert finished == ["R1"]
@@ solution
from collections import deque


class ChargingStation:
    def __init__(self, num_chargers, charge_rate):
        if charge_rate <= 0:
            raise ValueError("charge_rate must be positive")
        self.num_chargers = num_chargers
        self.charge_rate = charge_rate      # percent per minute
        self.charging = {}                  # robot_id -> battery
        self.queue = deque()
        self._subscribers = []

    def subscribe(self, callback):
        self._subscribers.append(callback)

    def request(self, robot_id, battery):
        if not 0 <= battery <= 100:
            raise ValueError("battery must be between 0 and 100")
        if robot_id in self.charging or any(rid == robot_id for rid, _ in self.queue):
            raise ValueError(f"robot {robot_id} is already here")
        if len(self.charging) < self.num_chargers:
            self.charging[robot_id] = battery
        else:
            self.queue.append((robot_id, battery))

    def tick(self, minutes):
        finished = []
        for robot_id in list(self.charging):
            self.charging[robot_id] = min(100, self.charging[robot_id] + self.charge_rate * minutes)
            if self.charging[robot_id] >= 100:
                del self.charging[robot_id]
                finished.append(robot_id)
        for robot_id in finished:
            self._next_in_line()
            for callback in self._subscribers:
                callback(robot_id)

    def _next_in_line(self):
        if self.queue:
            robot_id, battery = self.queue.popleft()
            self.charging[robot_id] = battery

    def leave(self, robot_id):
        if robot_id in self.charging:
            del self.charging[robot_id]
            self._next_in_line()
        self.queue = deque((r, b) for r, b in self.queue if r != robot_id)

    def wait_time(self, robot_id):
        ids = [rid for rid, _ in self.queue]
        if robot_id not in ids:
            raise ValueError(f"robot {robot_id} is not in the queue")
        return ids.index(robot_id) * (100 / self.charge_rate)

station = ChargingStation(num_chargers=1, charge_rate=20)
station.request("R1", battery=50)
station.request("R2", battery=10)     # waits: the only charger is busy

station.leave("R1")
station.tick(1)
print(station.charging, list(station.queue))
# Expected: {'R2': 30} []
@@ notes
**Crashes**

1. `tick()` deletes from (and adds to) `self.charging` while iterating over it → `RuntimeError: dictionary changed size during iteration`. Iterate over `list(self.charging)`, or collect finished robots first, then remove them.
2. `wait_time()` raises `ValueError` if the robot isn't in the queue.
3. `charge_rate = 0` → `ZeroDivisionError` in `wait_time`. Validate in `__init__`.

**Wrong results**

4. `leave()` frees a charger but doesn't call `_next_in_line()`. The charger stays empty while robots wait.
5. Battery can exceed 100. Cap it with `min(100, ...)`.
6. The same robot can `request()` twice and appear in both places.
7. `wait_time` ignores current battery levels and the number of chargers. It's a rough guess at best.
8. Robots that finish charging just disappear. The caller is never told (see the extension).

**Latent bugs / design**

9. `leave()` deletes from the list while looping. Rebuild it instead: `self.queue = deque((r, b) for r, b in self.queue if r != robot_id)`.
10. No validation of `battery` (negative, > 100).

**Performance (follow-up):** `queue` as a list: `pop(0)` is O(n). `collections.deque` with `popleft()` is O(1).

**Extension:** `subscribe()` is the Observer pattern: the station calls every listener without knowing who they are.
@@@
title: Mock 3 · Path follower
kind: mock
time: 60 min
timer: 60
file: path_follower.py
@@ prompt
You're given a robot that follows a path, in one file:

- `path_follower.py`: moves the robot through a list of `(x, y)` waypoints at constant speed; `step(dt)` moves it for `dt` seconds

**Your tasks**

1. Find, prioritize and fix the issues.
2. Implement the `speed` property: reject values ≤ 0, also when changed later.
3. **Optional:** add a few quick tests for the key cases.
4. **Extension:** add an `eta()` method that returns the estimated time left, in seconds, to finish the path.
@@ followup
<details><summary>Why use <code>atan2</code> instead of <code>atan</code> for the heading?</summary>

`atan(dy / dx)` only returns -90° to 90° and crashes when `dx` is 0. `atan2(dy, dx)` handles every direction.
</details>

<details><summary>Why shouldn't you compare floats with <code>==</code>?</summary>

Rounding errors mean a computed float almost never equals a value exactly. Compare with a tolerance.
</details>

<details><summary>With a large <code>dt</code>, the robot can pass a waypoint in one step. What should happen to the leftover movement?</summary>

When a waypoint is reached, subtract that distance from the move and keep going toward the next waypoint in the same step.
</details>

<details><summary>How would you log every <code>step()</code> call without changing <code>step()</code> itself?</summary>

A Decorator: a function that wraps `step`, logs the arguments and result, and calls the original. Apply it with `@log_calls` above the method. The movement logic stays untouched.
</details>
@@ starter
import math


class PathFollower:
    def __init__(self, waypoints, speed, tolerance=0):
        self.waypoints = waypoints
        self.speed = speed               # m/s
        self.tolerance = tolerance          # how close counts as "reached"
        self.index = 0                      # the waypoint we're heading to
        self.position = waypoints[0]        # the robot starts on the first waypoint

    @property
    def speed(self):
        return self._speed

    @speed.setter
    def speed(self, value):
        # IMPLEMENT: reject values of 0 or less
        self._speed = value

    def heading(self):
        """Direction to the next waypoint, in degrees (0 = east, 90 = north)."""
        target = self.waypoints[self.index]
        dx = target[0] - self.position[0]
        dy = target[1] - self.position[1]
        return math.degrees(math.atan(dy / dx))

    def step(self, dt):
        """Move toward the next waypoint for dt seconds."""
        target = self.waypoints[self.index]
        dist = math.dist(self.position, target)
        if dist == self.tolerance:
            self.index += 1
            return
        move = self.speed * dt
        ratio = move / dist
        self.position = (
            self.position[0] + (target[0] - self.position[0]) * ratio,
            self.position[1] + (target[1] - self.position[1]) * ratio,
        )

    def remaining_distance(self):
        """Metres left until the last waypoint."""
        total = math.dist(self.position, self.waypoints[self.index])
        for i in range(self.index, len(self.waypoints) - 2):
            total += math.dist(self.waypoints[i], self.waypoints[i + 1])
        return total

    def done(self):
        """True once the last waypoint is reached."""
        return self.index == len(self.waypoints)

robot = PathFollower([(0, 0), (10, 0), (10, 10)], speed=2)
robot.step(1)
print(robot.position)
# Expected: (2.0, 0.0)

print(robot.remaining_distance())
# Expected: 18.0
@@ tests
def test_empty_waypoints_raises_value_error():
    with raises(ValueError):
        PathFollower([], speed=1)

def test_non_positive_speed_raises_value_error():
    with raises(ValueError):
        PathFollower([(0, 0), (1, 0)], speed=0)

def test_speed_cannot_be_set_to_zero_later():
    f = PathFollower([(0, 0), (1, 0)], speed=1)
    with raises(ValueError):
        f.speed = 0
    assert f.speed == 1

def test_heading_straight_line():
    assert PathFollower([(0, 0), (10, 0)], speed=1).heading() == 0

def test_heading_target_directly_above():
    assert PathFollower([(0, 0), (0, 5)], speed=1).heading() == 90

def test_heading_target_to_the_left():
    assert PathFollower([(0, 0), (-5, 0)], speed=1).heading() == 180

def test_first_step_moves_towards_the_next_waypoint():
    f = PathFollower([(0, 0), (10, 0)], speed=2)
    f.step(1)
    assert f.position == (2.0, 0.0)

def test_overshoot_stops_at_the_waypoint():
    f = PathFollower([(0, 0), (1, 0)], speed=100)
    f.step(1)
    assert f.position == (1, 0) and f.done()

def test_step_after_done_does_nothing():
    f = PathFollower([(0, 0), (1, 0)], speed=100)
    f.step(1)
    f.step(1)
    assert f.position == (1, 0)

def test_heading_after_done_raises_clear_error():
    f = PathFollower([(0, 0), (1, 0)], speed=100)
    f.step(1)
    with raises(ValueError):
        f.heading()

def test_remaining_distance_includes_every_segment():
    assert PathFollower([(0, 0), (3, 0), (3, 4)], speed=1).remaining_distance() == 7.0

def test_remaining_distance_is_zero_when_done():
    f = PathFollower([(0, 0), (1, 0)], speed=100)
    f.step(1)
    assert f.remaining_distance() == 0

def test_reaches_the_final_waypoint():
    f = PathFollower([(0, 0), (4, 0), (4, 3)], speed=1)
    for _ in range(10):
        f.step(1)
    assert f.done() and f.position == (4, 3)

def test_extension_eta_is_remaining_time_in_seconds():
    assert PathFollower([(0, 0), (10, 0)], speed=2).eta() == 5.0
@@ solution
import math


class PathFollower:
    def __init__(self, waypoints, speed, tolerance=0.01):
        if not waypoints:
            raise ValueError("waypoints must not be empty")
        self.waypoints = waypoints
        self.speed = speed               # m/s, checked by the setter
        self.tolerance = tolerance
        self.index = 1                   # waypoints[0] is where we start
        self.position = waypoints[0]

    @property
    def speed(self):
        return self._speed

    @speed.setter
    def speed(self, value):
        if value <= 0:
            raise ValueError("speed must be positive")
        self._speed = value

    def heading(self):
        if self.done():
            raise ValueError("path is already done")
        target = self.waypoints[self.index]
        dx = target[0] - self.position[0]
        dy = target[1] - self.position[1]
        return math.degrees(math.atan2(dy, dx))

    def step(self, dt):
        if self.done():
            return
        target = self.waypoints[self.index]
        dist = math.dist(self.position, target)
        move = self.speed * dt
        if dist <= self.tolerance or move >= dist:
            self.position = target
            self.index += 1
            return
        ratio = move / dist
        self.position = (
            self.position[0] + (target[0] - self.position[0]) * ratio,
            self.position[1] + (target[1] - self.position[1]) * ratio,
        )

    def remaining_distance(self):
        if self.done():
            return 0.0
        total = math.dist(self.position, self.waypoints[self.index])
        for i in range(self.index, len(self.waypoints) - 1):
            total += math.dist(self.waypoints[i], self.waypoints[i + 1])
        return total

    def eta(self):
        return self.remaining_distance() / self.speed

    def done(self):
        return self.index == len(self.waypoints)

robot = PathFollower([(0, 0), (10, 0), (10, 10)], speed=2)
robot.step(1)
print(robot.position)
# Expected: (2.0, 0.0)

print(robot.remaining_distance())
# Expected: 18.0
@@ notes
**Crashes**

1. `heading()`: `dy / dx` → `ZeroDivisionError` when the target is straight up or down.
2. `step()` and `heading()` after the path is done → `IndexError`.
3. Empty `waypoints` → `IndexError` in `__init__`. Validate.

**Wrong results**

4. `heading()`: `atan` only returns -90° to 90°, so it's wrong for targets to the left. Use `math.atan2(dy, dx)`.
5. `step()`: `dist == self.tolerance` is float equality; the robot almost never matches exactly. Use `dist <= self.tolerance`.
6. `step()`: no clamping. If `move > dist`, `ratio > 1` and the robot overshoots the waypoint.
7. `remaining_distance()`: `range(..., len - 2)` skips the last segment. Should be `len - 1`.
8. `index` starts at 0, the waypoint the robot is already on, so the first `step()` is wasted and `heading()` points nowhere. Start at 1.

**Design**

9. `tolerance=0` is a bad default for floats. Use a small value like `0.01`.
10. Leftover movement after reaching a waypoint is lost. Optionally carry it into the next segment.

**Implement:** `speed` as a `@property` with a validating setter (encapsulation). `__init__` goes through the setter too, so a bad speed can never get in.
@@@
title: Mock 4 · Inventory and order picking
kind: mock
time: 60 min
timer: 60
file: orders.py
@@ prompt
You're given a warehouse inventory system, split across two files:

- `inventory.py`: how much of each item (SKU) is in stock, and which shelf it's on
- `orders.py`: creates orders (reserving stock), cancels them (returning it), and builds a pick list of shelves for a robot to visit

**Your tasks**

1. Find, prioritize and fix the issues.
2. Implement `Inventory.transaction()`: restore the stock if the block raises.
3. **Optional:** add a few quick tests for the key cases.
4. **Extension:** make `pick_list` also say what to pick on each shelf, e.g. `{"A1": [("bolt", 3)]}`.
@@ followup
<details><summary><code>create_order</code> stores the caller's dict as-is. Why is that risky?</summary>

The order and the caller share one dict. If the caller changes it later, the order changes too. Store `dict(items)`.
</details>

<details><summary><code>create_order</code> returns <code>None</code> when it fails. What's wrong with that, and what's better?</summary>

`None` hides the reason and is easy to ignore. Raise a specific exception such as `InsufficientStock`.
</details>

<details><summary>Two orders are created at the same time. How could the stock go wrong, and how do you prevent it?</summary>

Both can pass the stock check before either removes anything. Make check-and-remove atomic with a lock or a single conditional database update.
</details>

<details><summary>An old system sends orders in a different format (<code>{"line_items": [...]}</code>). How do you accept them without changing <code>create_order</code>?</summary>

An Adapter: a small function that converts the legacy shape into the `{sku: qty}` dict `create_order()` already accepts. Nothing else needs to know the legacy format exists.
</details>
@@ starter
# --- inventory
from contextlib import contextmanager


class Inventory:
    def __init__(self):
        self.stock = {}          # sku -> quantity
        self.locations = {}      # sku -> shelf id

    def add(self, sku, qty, shelf):
        """Add qty units of an item to the given shelf (new item or restock)."""
        self.stock[sku] = qty
        self.locations[sku] = shelf

    def remove(self, sku, qty):
        """Take qty units out of stock."""
        self.stock[sku] -= qty

    @contextmanager
    def transaction(self):
        # IMPLEMENT: restore the stock if the with-block raises
        yield


# --- orders
class OrderPicker:
    def __init__(self, inventory):
        self.inventory = inventory
        self.orders = {}                    # order id -> {sku: qty}
        self.next_id = 0

    def create_order(self, items):
        """Reserve stock for {sku: qty} and return the new order id."""
        for sku, qty in items.items():
            if self.inventory.stock[sku] < qty:
                return None
        self.next_id += 1
        self.orders[self.next_id] = items
        for sku, qty in items.items():
            self.inventory.remove(sku, qty)
        return self.next_id

    def pick_list(self, order_id):
        """The shelves a robot must visit for this order, in order."""
        items = self.orders[order_id]
        shelves = {}
        for sku in items:
            shelf = self.inventory.locations[sku]
            shelves[shelf] = sku
        return sorted(shelves)

    def cancel(self, order_id):
        """Cancel the order and put its stock back."""
        items = self.orders.pop(order_id)
        for sku, qty in items.items():
            self.inventory.add(sku, qty, self.inventory.locations[sku])

    def low_stock(self, threshold=5):
        """Items with fewer than `threshold` units left."""
        return [sku for sku, qty in self.inventory.stock.items() if qty < threshold]

inv = Inventory()
inv.add("bolt", qty=10, shelf="A1")
inv.add("nut", qty=4, shelf="B2")

picker = OrderPicker(inv)
order = picker.create_order({"bolt": 3, "nut": 2})
print(inv.stock)
# Expected: {'bolt': 7, 'nut': 2}

picker.cancel(order)
print(inv.stock)
# Expected: {'bolt': 10, 'nut': 4}
@@ tests
def rejected(fn):
    """True if fn() refuses cleanly: returns None or raises a specific error (not a bare KeyError)."""
    try:
        return fn() is None
    except KeyError as e:
        return type(e) is not KeyError
    except Exception:
        return True

def setup():
    inv = Inventory()
    inv.add("a", 10, "S1")
    return inv, OrderPicker(inv)

def test_restocking_adds_to_existing_stock():
    inv, _ = setup()
    inv.add("a", 5, "S1")
    assert inv.stock["a"] == 15

def test_cancelling_an_order_returns_its_stock():
    inv, p = setup()
    oid = p.create_order({"a": 3})
    assert inv.stock["a"] == 7
    p.cancel(oid)
    assert inv.stock["a"] == 10

def test_order_that_cannot_be_filled_changes_nothing():
    inv, p = setup()
    assert rejected(lambda: p.create_order({"a": 50}))
    assert inv.stock["a"] == 10 and p.orders == {}

def test_ordering_an_unknown_sku_is_rejected_cleanly():
    _, p = setup()
    assert rejected(lambda: p.create_order({"ghost": 1}))
    assert p.orders == {}

def test_non_positive_quantity_is_rejected():
    _, p = setup()
    assert rejected(lambda: p.create_order({"a": 0}))
    assert p.orders == {}

def test_order_keeps_its_own_copy_of_items():
    inv, p = setup()
    items = {"a": 2}
    oid = p.create_order(items)
    items["a"] = 99
    p.cancel(oid)
    assert inv.stock["a"] == 10

def test_stock_never_goes_negative():
    inv, _ = setup()
    try:
        inv.remove("a", 50)
    except Exception:
        pass
    assert inv.stock["a"] >= 0

def test_two_skus_on_the_same_shelf_both_get_picked():
    inv, p = setup()
    inv.add("b", 5, "S2")
    inv.add("c", 5, "S1")
    oid = p.create_order({"a": 1, "b": 1, "c": 1})
    picks = p.pick_list(oid)
    assert sorted(picks) == ["S1", "S2"]

def test_transaction_keeps_changes_when_nothing_fails():
    inv, _ = setup()
    with inv.transaction():
        inv.remove("a", 3)
    assert inv.stock["a"] == 7

def test_transaction_restores_stock_when_the_block_raises():
    inv, _ = setup()
    try:
        with inv.transaction():
            inv.remove("a", 3)
            raise RuntimeError("boom")
    except RuntimeError as e:
        assert str(e) == "boom"
    assert inv.stock["a"] == 10

def test_extension_pick_list_has_items_and_quantities_per_shelf():
    inv, p = setup()
    inv.add("b", 5, "S2")
    inv.add("c", 5, "S1")
    oid = p.create_order({"b": 1, "a": 2, "c": 3})
    assert p.pick_list(oid) == {"S1": [("a", 2), ("c", 3)], "S2": [("b", 1)]}
@@ solution
# --- inventory
from contextlib import contextmanager


class InsufficientStock(Exception):
    pass


class Inventory:
    def __init__(self):
        self.stock = {}          # sku -> quantity
        self.locations = {}      # sku -> shelf id

    def add(self, sku, qty, shelf):
        if qty <= 0:
            raise ValueError("qty must be positive")
        self.stock[sku] = self.stock.get(sku, 0) + qty
        self.locations[sku] = shelf

    def remove(self, sku, qty):
        if qty <= 0:
            raise ValueError("qty must be positive")
        if self.stock.get(sku, 0) < qty:
            raise InsufficientStock(sku)
        self.stock[sku] -= qty

    @contextmanager
    def transaction(self):
        snapshot = dict(self.stock)
        try:
            yield
        except Exception:
            self.stock = snapshot
            raise


# --- orders
from collections import defaultdict


class OrderPicker:
    def __init__(self, inventory):
        self.inventory = inventory
        self.orders = {}
        self.next_id = 0

    def create_order(self, items):          # items: {sku: qty}
        for sku, qty in items.items():
            if qty <= 0:
                raise ValueError("qty must be positive")
            if self.inventory.stock.get(sku, 0) < qty:
                raise InsufficientStock(sku)
        with self.inventory.transaction():
            for sku, qty in items.items():
                self.inventory.remove(sku, qty)
        self.next_id += 1
        self.orders[self.next_id] = dict(items)
        return self.next_id

    def pick_list(self, order_id):
        by_shelf = defaultdict(list)
        for sku, qty in self.orders[order_id].items():
            by_shelf[self.inventory.locations[sku]].append((sku, qty))
        return {shelf: sorted(lines) for shelf, lines in sorted(by_shelf.items())}

    def cancel(self, order_id):
        if order_id not in self.orders:
            raise KeyError(f"unknown order {order_id}")
        for sku, qty in self.orders.pop(order_id).items():
            self.inventory.stock[sku] += qty

    def low_stock(self, threshold=5):
        return [sku for sku, qty in self.inventory.stock.items() if qty < threshold]

inv = Inventory()
inv.add("bolt", qty=10, shelf="A1")
inv.add("nut", qty=4, shelf="B2")

picker = OrderPicker(inv)
order = picker.create_order({"bolt": 3, "nut": 2})
print(inv.stock)
# Expected: {'bolt': 7, 'nut': 2}

picker.cancel(order)
print(inv.stock)
# Expected: {'bolt': 10, 'nut': 4}
@@ notes
**Wrong results (most serious here)**

1. `Inventory.add()` overwrites stock instead of adding. Restocking 5 units resets stock to 5.
2. `cancel()` uses `add()`, so it overwrites stock with the order quantity. Stock is lost on every cancel.
3. `pick_list()`: `shelves[shelf] = sku` overwrites when two SKUs share a shelf. Items get lost from the list.

**Crashes**

4. `create_order()` → `KeyError` for an unknown SKU.
5. `cancel()` → bare `KeyError` for an unknown order id. Raise one with a clear message.

**Latent bugs**

6. `remove()` can make stock negative. Add a check.
7. `self.orders[...] = items` stores the caller's dict. If they change it later, the order changes. Store `dict(items)`.
8. No validation for `qty <= 0`.

**Design**

9. Returning `None` on failure hides the reason. Raise a specific exception (e.g. `InsufficientStock`).
10. Separate `add_sku(sku, shelf)` from `restock(sku, qty)` so their meaning is clear.
11. `sorted(shelves)` is alphabetical, not the shortest route. Fine as a first version; mention it.

**Implement:** `transaction()` snapshots `stock`, yields, and restores the snapshot if the block raises. `create_order()` wraps its removals in it, so an order is all-or-nothing.
@@@
title: Mock 5 · Fleet monitor (build from scratch)
kind: mock
time: 60 min
timer: 60
file: monitor.py
@@ prompt
You're asked to build a fleet monitor, split across two files:

- `events.py`: the `Event` data (`timestamp`, `robot_id`, `kind`) and the valid kinds. Already finished.
- `monitor.py`: an empty `FleetMonitor` for you to build:
  - `record(event)`: store it. Events can arrive out of order; reject unknown kinds.
  - `events_between(robot_id, start, end)`: that robot's events in the range, in time order
  - `silent_robots(now, timeout)`: robots not heard from for more than `timeout` seconds
  - `busy_time(robot_id)`: total time from each `start_task` to its matching `end_task`

**Your tasks**

1. Design first. Explain your data structure choices out loud (5 min).
2. Implement it (30 min).
3. Write tests for: out-of-order events, a task that never ends (15 min).
@@ followup
<details><summary>Which data structures did you use for events, and why?</summary>

A dict of lists per robot: queries are always per robot, so lookup is O(1). `bisect.insort` keeps each list sorted even when events arrive late.
</details>

<details><summary>How fast is <code>events_between</code> with 1 million events?</summary>

`bisect` finds both ends of the range in O(log n), then slices. No scan of every event.
</details>

<details><summary>How would you add a new event type with as few code changes as possible?</summary>

Keep the valid kinds in one place (a set or an `Enum`). Adding a kind is then a one-line change.
</details>

<details><summary>How would you test <code>silent_robots</code> if it read the real clock instead of taking <code>now</code>?</summary>

Dependency injection: pass a clock function into the constructor (`clock=time.time` by default). Tests pass a fake clock that returns fixed values, so results never depend on when the test runs.
</details>
@@ starter
from dataclasses import dataclass

# --- events
VALID_KINDS = {"start_task", "end_task", "heartbeat", "error"}


@dataclass(frozen=True, order=True)
class Event:
    timestamp: float     # seconds
    robot_id: str
    kind: str            # one of VALID_KINDS

# --- monitor
class FleetMonitor:
    def __init__(self):
        ...

    def record(self, event):
        ...

    def events_between(self, robot_id, start, end):
        ...

    def silent_robots(self, now, timeout):
        ...

    def busy_time(self, robot_id):
        ...

monitor = FleetMonitor()
monitor.record(Event(timestamp=10, robot_id="R1", kind="start_task"))
monitor.record(Event(timestamp=5, robot_id="R1", kind="heartbeat"))     # arrives late
monitor.record(Event(timestamp=30, robot_id="R1", kind="end_task"))
monitor.record(Event(timestamp=95, robot_id="R2", kind="heartbeat"))

print(monitor.busy_time("R1"))
# Expected: 20.0

print(monitor.silent_robots(now=100, timeout=30))
# Expected: ['R1']
@@ tests
def test_record_rejects_unknown_kind():
    with raises(ValueError):
        FleetMonitor().record(Event(0, "R1", "nonsense"))

def test_events_between_filters_by_time_and_robot():
    m = FleetMonitor()
    for t in (5, 15, 25):
        m.record(Event(t, "R1", "heartbeat"))
    m.record(Event(10, "R2", "heartbeat"))
    assert [e.timestamp for e in m.events_between("R1", 5, 20)] == [5, 15]

def test_events_between_is_in_time_order_even_if_recorded_out_of_order():
    m = FleetMonitor()
    for t in (20, 5, 10):
        m.record(Event(t, "R1", "heartbeat"))
    assert [e.timestamp for e in m.events_between("R1", 0, 100)] == [5, 10, 20]

def test_events_between_unknown_robot_is_empty():
    assert list(FleetMonitor().events_between("ghost", 0, 100)) == []

def test_silent_robots_flags_only_overdue_robots():
    m = FleetMonitor()
    m.record(Event(0, "R1", "heartbeat"))
    m.record(Event(90, "R2", "heartbeat"))
    assert list(m.silent_robots(now=100, timeout=30)) == ["R1"]

def test_silent_robots_uses_the_latest_event():
    m = FleetMonitor()
    m.record(Event(95, "R1", "heartbeat"))
    m.record(Event(10, "R1", "heartbeat"))
    assert list(m.silent_robots(now=100, timeout=30)) == []

def test_busy_time_sums_matched_pairs():
    m = FleetMonitor()
    for t, kind in [(0, "start_task"), (10, "end_task"), (20, "start_task"), (25, "end_task")]:
        m.record(Event(t, "R1", kind))
    assert m.busy_time("R1") == 15

def test_busy_time_ignores_a_start_with_no_end():
    m = FleetMonitor()
    for t, kind in [(0, "start_task"), (10, "end_task"), (20, "start_task")]:
        m.record(Event(t, "R1", kind))
    assert m.busy_time("R1") == 10
@@ solution
from dataclasses import dataclass

# --- events
VALID_KINDS = {"start_task", "end_task", "heartbeat", "error"}


@dataclass(frozen=True, order=True)
class Event:
    timestamp: float     # seconds
    robot_id: str
    kind: str            # one of VALID_KINDS

# --- monitor
import bisect
from collections import defaultdict


class FleetMonitor:
    def __init__(self):
        self._events = defaultdict(list)     # robot_id -> events, kept sorted by time
        self._last_seen = {}                 # robot_id -> latest timestamp

    def record(self, event):
        if event.kind not in VALID_KINDS:
            raise ValueError(f"Unknown event kind: {event.kind}")
        bisect.insort(self._events[event.robot_id], event)   # stays sorted
        previous = self._last_seen.get(event.robot_id, event.timestamp)
        self._last_seen[event.robot_id] = max(previous, event.timestamp)

    def events_between(self, robot_id, start, end):
        events = self._events.get(robot_id, [])
        lo = bisect.bisect_left(events, start, key=lambda e: e.timestamp)
        hi = bisect.bisect_right(events, end, key=lambda e: e.timestamp)
        return events[lo:hi]

    def silent_robots(self, now, timeout):
        return sorted(r for r, t in self._last_seen.items() if now - t > timeout)

    def busy_time(self, robot_id):
        total, started = 0.0, None
        for e in self._events.get(robot_id, []):
            if e.kind == "start_task" and started is None:
                started = e.timestamp
            elif e.kind == "end_task" and started is not None:
                total += e.timestamp - started
                started = None
        return total

monitor = FleetMonitor()
monitor.record(Event(timestamp=10, robot_id="R1", kind="start_task"))
monitor.record(Event(timestamp=5, robot_id="R1", kind="heartbeat"))     # arrives late
monitor.record(Event(timestamp=30, robot_id="R1", kind="end_task"))
monitor.record(Event(timestamp=95, robot_id="R2", kind="heartbeat"))

print(monitor.busy_time("R1"))
# Expected: 20.0

print(monitor.silent_robots(now=100, timeout=30))
# Expected: ['R1']
@@ notes
**Why this design works**

- **One list of events per robot** (a dict: robot id → list of events). Every question is about one robot, so you jump straight to its events instead of searching through everyone's.
- **Keep each list sorted as you add** (`bisect.insort`). Events can arrive late; inserting each one in the right place keeps the list in time order, so you never have to sort again.
- **Find a time range with binary search** (`bisect_left` / `bisect_right`). Instead of checking every event, jump straight to where `start` and `end` would sit and slice between them: O(log n) instead of O(n).
- **Remember each robot's latest time separately** (the `_last_seen` dict). `silent_robots` only needs "when did I last hear from each robot", so it reads that dict instead of every event.
- **Make events read-only** (`frozen=True`). Once recorded, nothing can change an event by accident.

**Say this out loud:** if a robot starts a task but never finishes it, `busy_time` ignores that unfinished task. The spec doesn't say what to do, so tell the interviewer your choice and ask if it's what they expect.

**Could be better (mention if asked):** event kinds are plain strings, so a typo like `"heartbaet"` is only caught at runtime. An `Enum` makes them fixed.
```
