# Mock interview day

Today is the real thing: six full 60-minute sessions, one per sitting, under interview conditions, easiest first. Most mocks give you an unfamiliar codebase: you read it, explain it, find and fix the bugs in priority order, test, and summarise. One (Fleet monitor) hands you a spec instead, and you design and build it from scratch. Press **Check** to run the hidden test suite, but only once you think you're done, the way you'd hand in work to an interviewer.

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
You're given a robot task scheduler that assigns delivery tasks to idle robots. The code is in one file:

- `scheduler.py`: defines `Task` and `Robot`, and a `Scheduler` that gives each pending task (most urgent first) to the nearest idle robot that can afford the trip. Each metre costs 0.5% battery, and a robot must keep at least 10% after a trip.

**Your tasks**

1. Find, prioritize and fix the issues.
2. Write tests for: priority order, low battery, no idle robots, completing a task.
3. **Extension:** make the assignment rule pluggable (nearest robot vs. highest battery).
@@ followup
<details><summary>What happens with 10,000 tasks and 500 robots? How would you speed it up?</summary>

Every `assign_all()` re-sorts all tasks and scans every robot for every task. Keep pending tasks in a heap (`heapq`) so you only pop what you need, track idle robots in a `set` instead of scanning all of them, and compute each robot's trip cost once per task instead of repeatedly inside the comparison.
</details>

<details><summary>Why is <code>status</code> as a string a problem? What would you use instead?</summary>

A typo like `"asigned"` fails silently, and nothing documents the valid values. An `Enum` makes invalid states impossible to spell.
</details>

<details><summary>How would you make sure two robots never get the same task?</summary>

Assignment happens in one place, and the task's status changes in the same step. With concurrency, put a lock around `assign_all()`, or use an atomic "update where status is pending" in the database.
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
        self.robots = {r.id: r for r in robots}
        self.tasks = tasks

    def add_task(self, task):
        self.tasks.append(task)

    def pending(self):
        return [t for t in self.tasks if t.status == "pending"].sort(
            key=lambda t: t.priority, reverse=True
        )

    def trip_cost(self, robot, task):
        to_pickup = math.dist(robot.position, task.pickup)
        delivery = math.dist(task.pickup, task.dropoff)
        return to_pickup + delivery

    def can_do(self, robot, task):
        return robot.battery - self.trip_cost(robot, task) * 0.5 > 10

    def assign_all(self):
        assigned = []
        for task in self.pending():
            best = None
            for robot in self.robots.values():
                if robot.current_task is None and self.can_do(robot, task):
                    if best is None or self.trip_cost(robot, task) < self.trip_cost(best, task):
                        best = robot
            if best:
                best.current_task = task
                task.status = "assigned"
                assigned.append((best.id, task.id))
        return assigned

    def complete(self, robot_id):
        robot = self.robots[robot_id]
        task = robot.current_task
        robot.battery -= self.trip_cost(robot, task) * 0.5
        robot.position = task.dropoff
        task.status = "done"


s = Scheduler([Robot("R1", (0, 0), 80), Robot("R2", (10, 0), 50)])
s.add_task(Task("T1", 2, (1, 0), (5, 0)))
s.add_task(Task("T2", 5, (9, 0), (9, 4)))
print(s.assign_all())
@@ tests
def status(task):
    return getattr(task.status, "value", task.status)

def fleet():
    return Scheduler([Robot("R1", (0, 0), 80), Robot("R2", (10, 0), 50)])

def test_schedulers_do_not_share_tasks():
    a = Scheduler([])
    a.add_task(Task("T1", 1, (0, 0), (1, 0)))
    assert Scheduler([]).tasks == []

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
import math

BATTERY_PER_METRE = 0.5
MIN_BATTERY_AFTER_TRIP = 10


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


# Extension: interchangeable assignment rules (Strategy pattern)
def nearest_robot(candidates, task, cost):
    return min(candidates, key=lambda r: cost(r, task))

def highest_battery(candidates, task, cost):
    return max(candidates, key=lambda r: r.battery)


class Scheduler:
    def __init__(self, robots, tasks=None, choose=nearest_robot):
        self.robots = {r.id: r for r in robots}
        self.tasks = []
        self.choose = choose
        for task in tasks or []:
            self.add_task(task)

    def add_task(self, task):
        if any(t.id == task.id for t in self.tasks):
            raise ValueError(f"duplicate task id {task.id}")
        self.tasks.append(task)

    def pending(self):
        return sorted((t for t in self.tasks if t.status == Status.PENDING),
                      key=lambda t: t.priority, reverse=True)

    def trip_cost(self, robot, task):
        to_pickup = math.dist(robot.position, task.pickup)
        delivery = math.dist(task.pickup, task.dropoff)
        return to_pickup + delivery

    def can_do(self, robot, task):
        remaining = robot.battery - self.trip_cost(robot, task) * BATTERY_PER_METRE
        return remaining >= MIN_BATTERY_AFTER_TRIP

    def assign_all(self):
        assigned = []
        for task in self.pending():
            candidates = [r for r in self.robots.values()
                          if r.current_task is None and self.can_do(r, task)]
            if not candidates:
                continue
            best = self.choose(candidates, task, self.trip_cost)
            best.current_task = task
            task.status = Status.ASSIGNED
            assigned.append((best.id, task.id))
        return assigned

    def complete(self, robot_id):
        robot = self.robots[robot_id]
        task = robot.current_task
        if task is None:
            raise ValueError(f"robot {robot_id} has no task")
        robot.battery -= self.trip_cost(robot, task) * BATTERY_PER_METRE
        robot.position = task.dropoff
        task.status = Status.DONE
        robot.current_task = None


s = Scheduler([Robot("R1", (0, 0), 80), Robot("R2", (10, 0), 50)])
s.add_task(Task("T1", 2, (1, 0), (5, 0)))
s.add_task(Task("T2", 5, (9, 0), (9, 4)))
print(s.assign_all())
@@ hint
- What does `list.sort()` return?
- What happens when you call `complete()` on a robot with no task?
- After `complete()`, can the robot take another task?
- Re-read "at least 10%". Does `> 10` match that?
- What happens if you create two `Scheduler` objects without passing `tasks`?
- What happens if two tasks share an id?
@@ notes
**Crashes**
1. `pending()` returns `None`: `list.sort()` sorts in place and returns `None`, so `assign_all()` crashes. Use `sorted(...)`.
2. `complete()` crashes with `AttributeError` if the robot has no task. Raise a clear `ValueError` instead.

**Wrong results**
3. `complete()` never clears `robot.current_task`, so the robot stays busy forever.
4. `can_do()` uses `> 10`, but the rule is "at least 10%". Use `>=`.

**Latent bugs**
5. `tasks=[]` is a mutable default, shared between schedulers.
6. `current_task: Task = None` should be `Optional[Task] = None`.
7. Duplicate task ids are accepted.

**Design**
8. Status strings should be an `Enum` (typos like `"asigned"` silently break logic).
9. Magic numbers `0.5` and `10` should be named constants.
10. `trip_cost` is computed repeatedly in the inner loop.
11. `if best:` reads better as `if best is not None:`.
12. Sorting every task on every call is fine for small numbers. Use a heap for many tasks.

**Extension:** pass the rule in as a function (`choose=nearest_robot` or `choose=highest_battery`). That's the Strategy pattern: new rules plug in without touching `assign_all()`.
@@@
title: Mock 2 · Charging station
kind: mock
time: 60 min
timer: 60
file: charging.py
@@ prompt
You're given a charging station that charges robots on a fixed number of chargers. The code is in one file:

- `charging.py`: queues robots when every charger is busy, charges them on each `tick(minutes)`, and hands a free charger to the next robot in line once one reaches 100%

**Your tasks**

1. Find, prioritize and fix the issues.
2. Write tests for: queueing, a robot finishing, a robot leaving early.
3. **Extension:** return the list of robots that finished charging from `tick()`.
@@ followup
<details><summary>Why is <code>list.pop(0)</code> a problem for the queue? What would you use instead?</summary>

It's O(n): every remaining element has to shift down one slot. A `collections.deque` makes both ends O(1) instead.
</details>

<details><summary>How would you make <code>wait_time</code> more accurate?</summary>

Right now it ignores how charged the robots ahead already are and how many chargers run in parallel. A better estimate would track each queued robot's own target and sum `(100 - battery) / charge_rate` for whichever chargers free up soonest — more bookkeeping, for a number that's still only an estimate.
</details>

<details><summary>What if two threads called <code>request()</code> at the same time?</summary>

A race condition: both could see `len(self.charging) < self.num_chargers` as true and both claim a charger. A `threading.Lock` around the check-and-assign, or a single atomic update in a real datastore, avoids it.
</details>

<details><summary>Why does the fixed <code>leave()</code> rebuild <code>self.queue</code> with a list comprehension instead of deleting by index inside the loop?</summary>

Deleting from a list while iterating over it by index can skip the entry right after the one just removed, since every later index shifts down by one. Rebuilding the list from scratch sidesteps the problem entirely.
</details>
@@ starter
class ChargingStation:
    def __init__(self, num_chargers, charge_rate):
        self.num_chargers = num_chargers
        self.charge_rate = charge_rate      # percent per minute
        self.charging = {}                  # robot_id -> battery
        self.queue = []

    def request(self, robot_id, battery):
        if len(self.charging) < self.num_chargers:
            self.charging[robot_id] = battery
        else:
            self.queue.append((robot_id, battery))

    def tick(self, minutes):
        for robot_id in self.charging:
            self.charging[robot_id] += self.charge_rate * minutes
            if self.charging[robot_id] >= 100:
                del self.charging[robot_id]
                self._next_in_line()

    def _next_in_line(self):
        if self.queue:
            robot_id, battery = self.queue.pop(0)
            self.charging[robot_id] = battery

    def leave(self, robot_id):
        if robot_id in self.charging:
            del self.charging[robot_id]
        for i, (rid, _) in enumerate(self.queue):
            if rid == robot_id:
                del self.queue[i]

    def wait_time(self, robot_id):
        position = [rid for rid, _ in self.queue].index(robot_id)
        return position * (100 / self.charge_rate)

s = ChargingStation(num_chargers=1, charge_rate=20)
s.request("R1", battery=50)
s.request("R2", battery=0)
print(s.tick(1))
@@ tests
def station(num=1, rate=20):
    return ChargingStation(num_chargers=num, charge_rate=rate)

def test_request_fills_an_empty_charger():
    s = station()
    s.request("R1", battery=50)
    assert s.charging == {"R1": 50}
    assert s.queue == []

def test_request_queues_when_all_chargers_busy():
    s = station()
    s.request("R1", battery=50)
    s.request("R2", battery=10)
    assert "R2" not in s.charging
    assert s.queue == [("R2", 10)]

def test_request_rejects_invalid_battery():
    s = station()
    with raises(ValueError):
        s.request("R1", battery=150)
    with raises(ValueError):
        s.request("R2", battery=-1)

def test_request_rejects_a_robot_already_charging():
    s = station()
    s.request("R1", battery=50)
    with raises(ValueError):
        s.request("R1", battery=10)

def test_request_rejects_a_robot_already_queued():
    s = station(num=1)
    s.request("R1", battery=10)
    s.request("R2", battery=10)
    with raises(ValueError):
        s.request("R2", battery=20)

def test_zero_charge_rate_rejected_at_construction():
    with raises(ValueError):
        ChargingStation(num_chargers=1, charge_rate=0)

def test_tick_charges_robots_by_rate_times_minutes():
    s = station(rate=10)
    s.request("R1", battery=50)
    s.tick(2)
    assert s.charging["R1"] == 70

def test_extension_tick_returns_robots_that_finish():
    s = station(rate=100)
    s.request("R1", battery=50)
    finished = s.tick(1)
    assert finished == ["R1"]
    assert "R1" not in s.charging

def test_tick_pulls_next_robot_from_queue_when_one_finishes():
    s = station(num=1, rate=100)
    s.request("R1", battery=50)
    s.request("R2", battery=0)
    s.tick(1)
    assert s.charging == {"R2": 0}

def test_leave_while_charging_frees_the_charger_for_the_queue():
    s = station(num=1, rate=10)
    s.request("R1", battery=50)
    s.request("R2", battery=0)
    s.leave("R1")
    assert s.charging == {"R2": 0}

def test_leave_while_queued_removes_from_queue():
    s = station(num=1, rate=10)
    s.request("R1", battery=50)
    s.request("R2", battery=0)
    s.leave("R2")
    assert s.queue == []

def test_leave_unknown_robot_is_a_no_op():
    s = station()
    s.leave("ghost")

def test_wait_time_for_first_in_queue_is_zero_chargers_away():
    s = station(num=1, rate=25)
    s.request("R1", battery=0)
    s.request("R2", battery=0)
    assert s.wait_time("R2") == 0

def test_wait_time_unknown_robot_raises_clear_error():
    s = station()
    with raises(ValueError):
        s.wait_time("ghost")
@@ solution
class ChargingStation:
    def __init__(self, num_chargers, charge_rate):
        if charge_rate <= 0:
            raise ValueError("charge_rate must be positive")
        self.num_chargers = num_chargers
        self.charge_rate = charge_rate      # percent per minute
        self.charging = {}                  # robot_id -> battery
        self.queue = []

    def _known(self, robot_id):
        return robot_id in self.charging or any(rid == robot_id for rid, _ in self.queue)

    def request(self, robot_id, battery):
        if not 0 <= battery <= 100:
            raise ValueError("battery must be between 0 and 100")
        if self._known(robot_id):
            raise ValueError(f"robot {robot_id} already has a pending or active charge")
        if len(self.charging) < self.num_chargers:
            self.charging[robot_id] = battery
        else:
            self.queue.append((robot_id, battery))

    def tick(self, minutes):
        """Advance time; return the ids of robots that reach 100% this tick."""
        finished = []
        for robot_id in list(self.charging):                  # fix: snapshot before mutating
            self.charging[robot_id] = min(100, self.charging[robot_id] + self.charge_rate * minutes)
            if self.charging[robot_id] >= 100:
                del self.charging[robot_id]
                finished.append(robot_id)
        for _ in finished:
            self._next_in_line()
        return finished

    def _next_in_line(self):
        if self.queue:
            robot_id, battery = self.queue.pop(0)
            self.charging[robot_id] = battery

    def leave(self, robot_id):
        if robot_id in self.charging:
            del self.charging[robot_id]
            self._next_in_line()                               # fix: a free charger goes to the next in line
        else:
            self.queue = [(rid, b) for rid, b in self.queue if rid != robot_id]   # fix: rebuild, don't mutate mid-loop

    def wait_time(self, robot_id):
        ids = [rid for rid, _ in self.queue]
        if robot_id not in ids:
            raise ValueError(f"robot {robot_id} is not waiting in the queue")
        return ids.index(robot_id) * (100 / self.charge_rate)

s = ChargingStation(num_chargers=1, charge_rate=20)
s.request("R1", battery=50)
s.request("R2", battery=0)
print(s.tick(1))
@@ hint
- `tick()` loops over `self.charging` and deletes from it inside the same loop — what does Python do if you mutate a dict while iterating over it?
- What happens if `charge_rate` is `0`? Where does that actually blow up?
- `wait_time()` calls `.index()` on a plain list — what does that raise if the robot isn't in it, and is that a helpful error on its own?
- `leave()` frees a charger slot. Does anything happen afterwards for the robot that's been waiting?
- Can the same `robot_id` be passed to `request()` twice? What would that do to `self.charging` and `self.queue`?
- `leave()`'s second loop deletes from `self.queue` while iterating over `enumerate(self.queue)` — is that safe in general?
- `tick()` returns nothing right now — what would a caller actually need to know after calling it?
@@ notes
**Issues in priority order:** (1) crash: `tick()` deletes from `self.charging` while iterating over it directly, raising `RuntimeError: dictionary changed size during iteration` — iterate over `list(self.charging)` instead; (2) crash: `charge_rate <= 0` doesn't fail until `wait_time()` divides by it much later — validate eagerly, in the constructor; (3) crash: `wait_time()` raises a bare, confusing `ValueError` from `.index()` for a robot that isn't queued — catch it and raise a clearer one; (4) wrong result: `leave()` frees a charger but never calls `_next_in_line()`, so the next robot keeps waiting even though a charger is free; (5) wrong result: `request()` has no guard against registering the same robot twice, charging or queued; (6) latent: deleting from `self.queue` by index while iterating over it in `leave()` can skip entries — rebuild the list instead.

**Data structure:** `self.queue` is a plain list used as a FIFO queue — `pop(0)` and index-based deletion are both O(n). A `collections.deque` would make both ends O(1); it's kept as a list here to match the code you'd actually be handed in an interview, and flagged as a follow-up instead.

**OOP/design:** nothing to add here — this one is intentionally plain procedural code, the same shape a lot of real production code is in before anyone's reached for a pattern. The lesson is purely "read it, trust nothing, verify with a crash/wrong-result/latent sweep."

**Testing:** validating `charge_rate` and `battery` eagerly, at the constructor and `request()`, means a bad call fails immediately at the call site instead of producing a confusing error several calls later, inside `tick()` or `wait_time()`.
@@@
title: Mock 3 · Path follower
kind: mock
time: 60 min
timer: 60
file: path_follower.py
@@ prompt
You're given a robot that follows a path of `(x, y)` waypoints at constant speed, starting at `waypoints[0]`. The code is in one file:

- `path_follower.py`: moves the robot towards each waypoint in turn with `step(dt)`, and reports its heading, the distance left, and whether it's done

**Your tasks**

1. Find, prioritize and fix the issues.
2. Test: straight line, a target directly above (vertical), overshoot, calling `step` after done.
3. **Extension:** add `eta()` returning the remaining time in seconds.
@@ followup
<details><summary>Why <code>math.atan2</code> instead of <code>math.atan</code>?</summary>

`atan(dy / dx)` only ever returns an angle between -90° and 90°, so it's wrong whenever the target is behind the robot, and it crashes outright when `dx` is `0`. `atan2(dy, dx)` takes both signs into account, covers the full -180° to 180° range, and never divides by anything.
</details>

<details><summary>Why not compare floats with <code>==</code>?</summary>

Floating-point arithmetic accumulates tiny rounding errors, so a value that's "mathematically" exactly the target almost never prints as exactly equal to it. Compare with a tolerance instead (`<=`, or `math.isclose`).
</details>

<details><summary>If <code>dt</code> is large, the robot could skip past a waypoint in a single <code>step()</code>. How would you handle the leftover movement?</summary>

Clamp the move to the remaining distance, snap to the waypoint, advance `self.index`, and carry the leftover `dt` (or leftover distance) into the next waypoint's segment instead of discarding it.
</details>

<details><summary>What else, besides robots, uses this exact "distance, direction, step" pattern?</summary>

Anything moving towards a target at a fixed rate — a progress bar's current value, a camera panning towards a point, an animation easing towards a target frame. The geometry is the same whether "distance" means metres or percent.
</details>
@@ starter
import math


class PathFollower:
    def __init__(self, waypoints, speed, tolerance=0):
        self.waypoints = waypoints
        self.speed = speed               # m/s
        self.tolerance = tolerance
        self.index = 1
        self.position = waypoints[0]

    def heading(self):
        """Angle in degrees from the current position to the next waypoint."""
        target = self.waypoints[self.index]
        dx = target[0] - self.position[0]
        dy = target[1] - self.position[1]
        return math.degrees(math.atan(dy / dx))

    def step(self, dt):
        """Move for dt seconds towards the current waypoint."""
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
        """Straight-line distance left to travel to finish the whole path."""
        total = math.dist(self.position, self.waypoints[self.index])
        for i in range(self.index, len(self.waypoints) - 2):
            total += math.dist(self.waypoints[i], self.waypoints[i + 1])
        return total

    def done(self):
        return self.index == len(self.waypoints)


f = PathFollower([(0, 0), (10, 0), (10, 10)], speed=2)
f.step(1)
print(f.position)
@@ tests
def test_empty_waypoints_raises_value_error():
    with raises(ValueError):
        PathFollower([], speed=1)

def test_non_positive_speed_raises_value_error():
    with raises(ValueError):
        PathFollower([(0, 0), (1, 0)], speed=0)

def test_heading_straight_line():
    f = PathFollower([(0, 0), (10, 0)], speed=1)
    assert f.heading() == 0

def test_heading_target_directly_above_does_not_crash():
    f = PathFollower([(0, 0), (0, 5)], speed=1)
    assert f.heading() == 90

def test_heading_target_behind_and_left_uses_full_range():
    f = PathFollower([(0, 0), (-5, 0)], speed=1)
    assert f.heading() == 180

def test_step_moves_towards_target_without_overshoot():
    f = PathFollower([(0, 0), (10, 0)], speed=2)
    f.step(1)
    assert f.position == (2.0, 0.0)
    assert not f.done()

def test_step_overshoot_snaps_to_waypoint_and_advances():
    f = PathFollower([(0, 0), (1, 0), (1, 10)], speed=100)
    f.step(1)
    assert f.position == (1, 0)
    assert f.index == 2

def test_step_after_done_is_a_no_op():
    f = PathFollower([(0, 0), (1, 0)], speed=100)
    f.step(1)
    assert f.done()
    f.step(1)
    assert f.position == (1, 0)

def test_heading_after_done_raises_clear_error():
    f = PathFollower([(0, 0), (1, 0)], speed=100)
    f.step(1)
    with raises(ValueError):
        f.heading()

def test_remaining_distance_includes_every_segment():
    f = PathFollower([(0, 0), (3, 0), (3, 4)], speed=1)
    assert f.remaining_distance() == 7.0

def test_remaining_distance_zero_when_done():
    f = PathFollower([(0, 0), (1, 0)], speed=100)
    f.step(1)
    assert f.remaining_distance() == 0

def test_extension_eta_uses_remaining_distance_and_speed():
    f = PathFollower([(0, 0), (10, 0)], speed=2)
    assert f.eta() == 5.0

def test_multi_step_reaches_final_waypoint():
    f = PathFollower([(0, 0), (4, 0), (4, 3)], speed=1)
    for _ in range(10):
        f.step(1)
    assert f.done()
    assert f.position == (4, 3)
@@ solution
import math


class PathFollower:
    def __init__(self, waypoints, speed, tolerance=0.01):
        if not waypoints:
            raise ValueError("waypoints must not be empty")
        if speed <= 0:
            raise ValueError("speed must be positive")
        self.waypoints = waypoints
        self.speed = speed               # m/s
        self.tolerance = tolerance
        self.index = 1
        self.position = waypoints[0]

    def heading(self):
        """Angle in degrees from the current position to the next waypoint."""
        if self.done():
            raise ValueError("path is already done")
        target = self.waypoints[self.index]
        dx = target[0] - self.position[0]
        dy = target[1] - self.position[1]
        return math.degrees(math.atan2(dy, dx))      # fix: handles dx == 0 and every quadrant

    def step(self, dt):
        """Move for dt seconds towards the current waypoint."""
        if self.done():
            return
        target = self.waypoints[self.index]
        dist = math.dist(self.position, target)
        move = self.speed * dt
        if dist <= self.tolerance or move >= dist:    # fix: tolerance and overshoot, not == 
            self.position = target
            self.index += 1
            return
        ratio = move / dist
        self.position = (
            self.position[0] + (target[0] - self.position[0]) * ratio,
            self.position[1] + (target[1] - self.position[1]) * ratio,
        )

    def remaining_distance(self):
        """Straight-line distance left to travel to finish the whole path."""
        if self.done():
            return 0.0
        total = math.dist(self.position, self.waypoints[self.index])
        for i in range(self.index, len(self.waypoints) - 1):     # fix: - 1, not - 2
            total += math.dist(self.waypoints[i], self.waypoints[i + 1])
        return total

    def eta(self):
        """Estimated remaining time in seconds at the current speed."""
        return self.remaining_distance() / self.speed

    def done(self):
        return self.index == len(self.waypoints)


f = PathFollower([(0, 0), (10, 0), (10, 10)], speed=2)
f.step(1)
print(f.position)
@@ hint
- `heading()` divides `dy / dx` — what happens when the target is directly above or below the robot (`dx == 0`)?
- `atan()` alone can only return values across one 180° half — is that correct for a target behind and to the left of the robot?
- `step()` checks `dist == self.tolerance` — when does a computed float distance land on an *exact* value like that?
- What happens if `step()` or `heading()` is called again after `done()` is already `True`?
- `step()` computes `ratio = move / dist` without checking `move` against `dist` first — what happens if the robot's speed would carry it past the waypoint in one step?
- `remaining_distance()`'s loop is `range(self.index, len(self.waypoints) - 2)` — trace it by hand for a 3-waypoint path. Which segment gets skipped?
- Default `tolerance=0` — is that a safe default to compare floats against?
@@ notes
**Issues in priority order:** (1) crash: `heading()` computes `dy / dx`, raising `ZeroDivisionError` whenever the target is directly above or below the robot; (2) wrong result: even when it doesn't crash, `atan(dy / dx)` gives the wrong angle for targets behind the robot — `atan2(dy, dx)` fixes both at once; (3) crash: calling `step()` or `heading()` once the path is already `done()` raises `IndexError` — guard with an early return; (4) wrong result: `step()` compares `dist == self.tolerance`, which almost never matches for floats — use `dist <= self.tolerance`; (5) wrong result: `step()` never clamps an overshoot, so a large `dt` can send the robot past the waypoint instead of stopping on it; (6) wrong result: `remaining_distance()`'s range stops one segment too early, silently dropping the last leg's distance; (7) latent: `tolerance=0` is a fragile default for a floating-point comparison — a small positive value is safer.

**Data structure:** nothing exotic here — this is the same `(x, y)` tuple math you'd use for any "move towards a point" logic (camera panning, UI animation, pathing). The exercise is about rigor with floats and edge cases, not the data structure itself.

**OOP/design:** no patterns here either, by design — not every real task needs one, and forcing one in would be exactly the "jammed in" problem this mock set is trying to avoid.

**Testing:** cover the edge cases explicitly, not just the common path — a target straight ahead, one directly above (`dx == 0`), an overshoot (`dt` larger than needed), and calling `step()` again after the path is already done.
@@@
title: Mock 4 · Inventory and order picking
kind: mock
time: 60 min
timer: 60
file: inventory.py
@@ prompt
You're given a warehouse inventory system that tracks stock and the orders that use it. The code is in one file:

- `inventory.py`: an `Inventory` that stores how many of each item (SKU) there are and which shelf it's on, and an `OrderPicker` that creates orders (taking their stock), cancels them (returning it), and builds a pick list telling a robot which shelves to visit.

**Your tasks**

1. Find, prioritize and fix the issues.
2. Test: restocking, cancelling an order, two SKUs on the same shelf, ordering an unknown SKU.
3. **Extension:** make `pick_list` return shelves **with** the items and quantities to pick at each.
@@ followup
<details><summary>Why is storing the caller's <code>items</code> dict directly risky?</summary>

The order and the caller share the same dict. If the caller changes it later, the order silently changes too. Store a copy: `dict(items)`.
</details>

<details><summary><code>create_order</code> returns <code>None</code> on failure. Is that a good API? What else could you do?</summary>

`None` hides the reason and is easy to forget to check. Raise a specific exception such as `InsufficientStock(sku)` so the caller knows exactly what went wrong.
</details>

<details><summary>How would you keep stock correct if two orders are created at the same time?</summary>

Both could pass the stock check before either removes anything. Make check-and-remove one atomic step: a lock around `create_order`, or a single conditional database update.
</details>
@@ starter
class Inventory:
    def __init__(self):
        self.stock = {}          # sku -> quantity
        self.locations = {}      # sku -> shelf id

    def add(self, sku, qty, shelf):
        self.stock[sku] = qty
        self.locations[sku] = shelf

    def remove(self, sku, qty):
        self.stock[sku] -= qty


class OrderPicker:
    def __init__(self, inventory):
        self.inventory = inventory
        self.orders = {}
        self.next_id = 0

    def create_order(self, items):          # items: {sku: qty}
        for sku, qty in items.items():
            if self.inventory.stock[sku] < qty:
                return None
        self.next_id += 1
        self.orders[self.next_id] = items
        for sku, qty in items.items():
            self.inventory.remove(sku, qty)
        return self.next_id

    def pick_list(self, order_id):
        items = self.orders[order_id]
        shelves = {}
        for sku in items:
            shelf = self.inventory.locations[sku]
            shelves[shelf] = sku
        return sorted(shelves)

    def cancel(self, order_id):
        items = self.orders.pop(order_id)
        for sku, qty in items.items():
            self.inventory.add(sku, qty, self.inventory.locations[sku])

    def low_stock(self, threshold=5):
        return [sku for sku in self.inventory.stock if self.inventory.stock[sku] < threshold]


inv = Inventory()
inv.add("bolt", 10, "A1")
inv.add("nut", 4, "A1")
picker = OrderPicker(inv)
order = picker.create_order({"bolt": 3, "nut": 2})
print(picker.pick_list(order))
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

def test_restock_adds_to_existing_stock():
    inv, _ = setup()
    inv.add("a", 5, "S1")
    assert inv.stock["a"] == 15

def test_create_order_takes_stock():
    inv, p = setup()
    p.create_order({"a": 3})
    assert inv.stock["a"] == 7

def test_cancel_returns_stock():
    inv, p = setup()
    oid = p.create_order({"a": 3})
    p.cancel(oid)
    assert inv.stock["a"] == 10

def test_order_that_cannot_be_filled_changes_nothing():
    inv, p = setup()
    assert rejected(lambda: p.create_order({"a": 50}))
    assert inv.stock["a"] == 10 and p.orders == {}

def test_unknown_sku_is_rejected_cleanly():
    inv, p = setup()
    assert rejected(lambda: p.create_order({"ghost": 1}))
    assert p.orders == {}

def test_non_positive_quantity_is_rejected():
    inv, p = setup()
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

def test_extension_pick_list_groups_items_by_shelf():
    inv, p = setup()
    inv.add("b", 5, "S2")
    inv.add("c", 5, "S1")
    oid = p.create_order({"b": 1, "a": 2, "c": 3})
    assert p.pick_list(oid) == {"S1": [("a", 2), ("c", 3)], "S2": [("b", 1)]}
@@ solution
from collections import defaultdict


class InsufficientStock(Exception):
    pass


class Inventory:
    def __init__(self):
        self.stock = {}          # sku -> quantity
        self.locations = {}      # sku -> shelf id

    def add(self, sku, qty, shelf):
        if qty <= 0:
            raise ValueError("qty must be positive")
        self.stock[sku] = self.stock.get(sku, 0) + qty     # fix: add, don't overwrite
        self.locations[sku] = shelf

    def remove(self, sku, qty):
        if qty <= 0:
            raise ValueError("qty must be positive")
        if self.stock.get(sku, 0) < qty:
            raise InsufficientStock(sku)                    # fix: never go negative
        self.stock[sku] -= qty


class OrderPicker:
    def __init__(self, inventory):
        self.inventory = inventory
        self.orders = {}
        self.next_id = 0

    def create_order(self, items):          # items: {sku: qty}
        for sku, qty in items.items():
            if qty <= 0:
                raise ValueError("qty must be positive")
            if self.inventory.stock.get(sku, 0) < qty:      # fix: unknown SKU has 0 stock
                raise InsufficientStock(sku)
        self.next_id += 1
        self.orders[self.next_id] = dict(items)             # fix: own copy
        for sku, qty in items.items():
            self.inventory.remove(sku, qty)
        return self.next_id

    def pick_list(self, order_id):
        """Extension: {shelf: [(sku, qty), ...]}, shelves in sorted order."""
        by_shelf = defaultdict(list)
        for sku, qty in self.orders[order_id].items():
            by_shelf[self.inventory.locations[sku]].append((sku, qty))
        return {shelf: sorted(lines) for shelf, lines in sorted(by_shelf.items())}

    def cancel(self, order_id):
        if order_id not in self.orders:
            raise KeyError(f"unknown order {order_id}")
        items = self.orders.pop(order_id)
        for sku, qty in items.items():
            self.inventory.stock[sku] += qty                # fix: return stock, don't overwrite

    def low_stock(self, threshold=5):
        return sorted(sku for sku, qty in self.inventory.stock.items() if qty < threshold)


inv = Inventory()
inv.add("bolt", 10, "A1")
inv.add("nut", 4, "A1")
picker = OrderPicker(inv)
order = picker.create_order({"bolt": 3, "nut": 2})
print(picker.pick_list(order))
@@ hint
- Call `add()` twice for the same SKU. What's the stock afterwards?
- `cancel()` calls `add()`. What does that do to the stock?
- Two SKUs on the same shelf: what does `shelves[shelf] = sku` keep?
- What happens when you order a SKU that was never added?
- The order stores `items` directly. What if the caller changes that dict later?
- Can `remove()` make stock negative?
@@ notes
**Wrong results (most serious here)**
1. `Inventory.add()` overwrites stock instead of adding. Restocking 5 units resets stock to 5.
2. `cancel()` uses `add()`, so it overwrites stock with the order quantity. Stock is lost on every cancel.
3. `pick_list()`: `shelves[shelf] = sku` overwrites when two SKUs share a shelf, so items get lost.

**Crashes**
4. `create_order()` raises `KeyError` for an unknown SKU.
5. `cancel()` raises a bare `KeyError` for an unknown order id.

**Latent bugs**
6. `remove()` can make stock negative.
7. `self.orders[...] = items` stores the caller's dict. If they change it later, the order changes. Store `dict(items)`.
8. No validation for `qty <= 0`.

**Design**
9. Returning `None` on failure hides the reason. Raise a specific exception such as `InsufficientStock`.
10. `add()` does two jobs. Separate `add_sku(sku, shelf)` from `restock(sku, qty)` so each is clear.
11. `sorted(shelves)` is alphabetical, not the shortest route. Fine as a first version; mention it.
@@@
title: Mock 5 · Fleet monitor (build from scratch)
kind: mock
time: 60 min
timer: 60
file: fleet_monitor.py
@@ prompt
You're asked to build a fleet monitor from scratch. There's no starting code, just a spec. It goes in one file:

- `fleet_monitor.py`: an `Event(timestamp, robot_id, kind)`, where `kind` is `start_task`, `end_task`, `heartbeat` or `error`, and a `FleetMonitor` with four methods:
  - `record(event)`: stores it. Events can arrive slightly out of order. Unknown kinds raise `ValueError`.
  - `events_between(robot_id, start, end)`: that robot's events in `[start, end]`, in time order
  - `silent_robots(now, timeout)`: ids of robots not heard from for more than `timeout` seconds, sorted
  - `busy_time(robot_id)`: total time between each `start_task` and its matching `end_task`

**Your tasks**

1. Design the classes first. Explain your data structure choices out loud (5 min).
2. Implement it (30 min).
3. Write tests, including out-of-order events and a `start_task` with no `end_task` (15 min).
@@ followup
<details><summary>Why did you pick that data structure for events?</summary>

A `dict` of lists, one per robot, keeps every query scoped to a single robot's events instead of scanning everything ever recorded. Inserting with `bisect.insort` keeps each list sorted as events arrive, even out of order, so range queries never need to re-sort.
</details>

<details><summary>How does <code>events_between</code> scale with 1,000,000 events?</summary>

Per robot, lookups are `bisect`-based range queries — O(log n) to find the bounds, not O(n) to scan every event. The one-dict-per-robot split also means one very active robot's history never slows down a query about a different robot.
</details>

<details><summary>How would you add a new event type without editing lots of code?</summary>

`VALID_KINDS` is the single place that knows the full set — `record()` checks against it, nothing else needs to. Adding a kind means adding one entry there, not hunting through every method for a hardcoded list.
</details>

<details><summary>What if <code>record()</code> needed to assign its own timestamp instead of trusting the caller? How would you keep that testable?</summary>

Dependency injection: pass a clock (a zero-argument callable, such as `time.time`, or a fake one in tests) into the constructor instead of calling `time.time()` directly inside `record()`. Tests can then inject a fake clock that returns fixed values, instead of fighting real wall-clock time.
</details>
@@ starter
# Fleet monitor: no starting code. Design it, then build it here.
#
# Event(timestamp, robot_id, kind)
#   kind is one of "start_task", "end_task", "heartbeat", "error"
#
# FleetMonitor
#   record(event)                         store it; events can arrive out of order;
#                                         unknown kinds raise ValueError
#   events_between(robot_id, start, end)  that robot's events in [start, end], in time order
#   silent_robots(now, timeout)           sorted ids of robots not heard from in over `timeout` s
#   busy_time(robot_id)                   total time between each start_task and its end_task
@@ tests
def test_record_rejects_unknown_kind():
    m = FleetMonitor()
    with raises(ValueError):
        m.record(Event(0, "R1", "nonsense"))

def test_record_accepts_every_valid_kind():
    m = FleetMonitor()
    for kind in ["start_task", "end_task", "heartbeat", "error"]:
        m.record(Event(0, "R1", kind))

def test_events_between_filters_by_time_and_robot():
    m = FleetMonitor()
    m.record(Event(5, "R1", "heartbeat"))
    m.record(Event(15, "R1", "heartbeat"))
    m.record(Event(25, "R1", "heartbeat"))
    m.record(Event(10, "R2", "heartbeat"))
    result = m.events_between("R1", 5, 20)
    assert [e.timestamp for e in result] == [5, 15]

def test_events_between_returns_in_time_order_even_if_recorded_out_of_order():
    m = FleetMonitor()
    m.record(Event(20, "R1", "heartbeat"))
    m.record(Event(5, "R1", "heartbeat"))
    m.record(Event(10, "R1", "heartbeat"))
    result = m.events_between("R1", 0, 100)
    assert [e.timestamp for e in result] == [5, 10, 20]

def test_events_between_empty_for_unknown_robot():
    m = FleetMonitor()
    assert m.events_between("ghost", 0, 100) == []

def test_silent_robots_flags_overdue_robots_only():
    m = FleetMonitor()
    m.record(Event(0, "R1", "heartbeat"))
    m.record(Event(90, "R2", "heartbeat"))
    assert m.silent_robots(now=100, timeout=30) == ["R1"]

def test_silent_robots_ignores_robot_not_yet_overdue():
    m = FleetMonitor()
    m.record(Event(95, "R1", "heartbeat"))
    assert m.silent_robots(now=100, timeout=30) == []

def test_busy_time_sums_matched_start_end_pairs():
    m = FleetMonitor()
    m.record(Event(0, "R1", "start_task"))
    m.record(Event(10, "R1", "end_task"))
    m.record(Event(20, "R1", "start_task"))
    m.record(Event(25, "R1", "end_task"))
    assert m.busy_time("R1") == 15

def test_busy_time_ignores_unmatched_start_task():
    m = FleetMonitor()
    m.record(Event(0, "R1", "start_task"))
    m.record(Event(10, "R1", "end_task"))
    m.record(Event(20, "R1", "start_task"))
    assert m.busy_time("R1") == 10
@@ solution
import bisect
from collections import defaultdict
from dataclasses import dataclass

VALID_KINDS = {"start_task", "end_task", "heartbeat", "error"}


@dataclass(order=True)
class Event:
    timestamp: float
    robot_id: str
    kind: str


class FleetMonitor:
    def __init__(self):
        self._events = defaultdict(list)     # robot_id -> events, kept sorted by timestamp
        self._last_seen = {}                 # robot_id -> latest timestamp seen

    def record(self, event):
        if event.kind not in VALID_KINDS:
            raise ValueError(f"unknown event kind: {event.kind}")
        bisect.insort(self._events[event.robot_id], event)
        self._last_seen[event.robot_id] = max(
            self._last_seen.get(event.robot_id, event.timestamp), event.timestamp
        )

    def events_between(self, robot_id, start, end):
        events = self._events.get(robot_id, [])
        times = [e.timestamp for e in events]
        lo = bisect.bisect_left(times, start)
        hi = bisect.bisect_right(times, end)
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
@@ hint
- What do you need to look up fast: by robot, by time range, or both?
- `events_between` needs results in time order — is it fine to sort on every call, or would keeping things sorted as you insert work better?
- What happens if a robot's events arrive out of order? Does your chosen structure handle that, or do you need to re-sort every time?
- `silent_robots` needs "when was this robot last seen". Do you need to scan every event to answer that, or can you keep a running record as events arrive?
- `busy_time`: what happens if a `start_task` never gets a matching `end_task`? Decide on a behaviour, and write a test for it.
- Which module has a binary-search insert/lookup for already-sorted lists?
@@ notes
There's no "issues in priority order" this time — nothing is broken, because nothing exists yet. What matters here is the design, not a bug hunt.

**Design choices to defend:** a `dict` of lists, one per robot, keeps every lookup scoped to a single robot's history instead of scanning every event ever recorded. Inserting with `bisect.insort` keeps each robot's list sorted as events arrive, even out of order, so `events_between` never needs to re-sort. A separate `_last_seen` dict means `silent_robots` doesn't need to scan every event either — it's updated once, incrementally, every time `record()` runs.

**OOP/design:** an unmatched `start_task` being ignored by `busy_time` is a judgement call, not a bug — say so out loud, and ask whether that's the expected behaviour before assuming either way. That's the kind of thing real specs leave unsaid, on purpose, to see how you handle it.

**Testing:** write the "boring" cases first (one event, two events already in order) before the edge cases (out-of-order arrival, an unmatched `start_task`, a robot that's never been heard from at all) — if the boring cases don't pass, the edge cases won't either.
@@@
title: Mock 6 · Warehouse robot task manager
kind: mock
time: 60 min
timer: 60
difficulty: hard
file: manager.py
@@ prompt
You're given a warehouse robot simulation that dispatches tasks and moves robots around a grid. The codebase is split across six files:

- `models.py`: defines the `Task`/`Robot` data and robot state
- `grid.py`: represents the grid robots move on
- `queue.py`: holds the priority queue tasks wait in
- `policy.py`: sets the battery rules
- `log.py`: records the event log
- `manager.py`: brings it together, dispatching tasks and running the simulation (no two robots collide or swap places on the same tick)

**Your tasks**

1. Find, prioritize and fix the issues. This is the hardest mock, so start with whatever crashes.
2. Implement the parts marked `# IMPLEMENT`: `Robot.set_state()` and `make_robot()` in `models.py`, and `events_since()` in `log.py`.
3. Test: dispatch order, a robot too low on battery, cancelling an assigned task, two robots heading for the same cell.
@@ followup
<details><summary>Why does the heap need a counter as well as the priority?</summary>

Without one, two tasks with equal priority force Python to compare the `Task` objects themselves as a tie-breaker, and `Task` has no `<`. A counter that only ever increases guarantees every heap entry is comparable, and ties fall back to insertion order.
</details>

<details><summary>Why Manhattan distance and not Euclidean here?</summary>

Robots only move horizontally or vertically, one cell per tick, so the real travel cost is the sum of the two axis distances, not the straight-line distance between them.
</details>

<details><summary>A robot can't afford a task. What should happen to the task, and to the robot?</summary>

The task should go back in the queue so another robot (or a recharged one) can take it. The robot should go charge rather than sit idle forever.
</details>

<details><summary>How would you add a smarter dispatch rule (closest robot first)?</summary>

Make the "which idle robot gets this task" choice pluggable: inject a `choose(candidates, task)` function instead of hardcoding "first idle robot". That's the same Strategy pattern as Mock 1's extension, applied to a different decision.
</details>

<details><summary>How would you create different robot types cleanly, instead of scattering keyword arguments everywhere they're constructed?</summary>

`make_robot(kind, id, position)` is a Factory: it centralises "what does a 'scout' vs a 'hauler' look like" in one place. Callers ask for a *kind*, not a list of fields.
</details>

<details><summary><code>BatteryPolicy.get_instance()</code> exists. Why doesn't <code>TaskManager</code> use it?</summary>

`get_instance()` is a Singleton accessor — it's real, working code, and the test suite shows it does guarantee one shared instance. But that shared state is exactly the problem: two unrelated `TaskManager`s (or two tests) would silently affect each other's battery policy. `TaskManager` instead takes `policy` via its constructor (dependency injection) — same "just one, used consistently" benefit, without a hidden global coupling.
</details>

<details><summary>What's good about this design?</summary>

Enums make invalid states hard to represent (and `set_state` makes them impossible), dataclasses keep the models terse, and the battery policy is injected rather than hardcoded, so it's easy to swap or test in isolation.
</details>
@@ starter
"""Warehouse robot task manager.

Robots move on a grid (one cell per tick, horizontal or vertical moves only),
pick up tasks, deliver them, and recharge at a charger.
Higher task priority = more urgent.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum

# --- models

class TaskStatus(Enum):
    PENDING = "pending"
    ASSIGNED = "assigned"
    IN_PROGRESS = "in_progress"
    DONE = "done"
    CANCELLED = "cancelled"

class RobotState(Enum):
    IDLE = "idle"
    MOVING = "moving"
    CHARGING = "charging"
    ERROR = "error"

@dataclass
class Task:
    id: str
    priority: int
    pickup: tuple
    dropoff: tuple
    status: TaskStatus = TaskStatus.PENDING
    created_at: int = 0

@dataclass
class Robot:
    id: str
    position: tuple
    battery: float = 100.0
    state: RobotState = RobotState.IDLE
    task: "Task | None" = None
    history: list = field(default_factory=list)

    @property
    def is_available(self):
        return self.state != RobotState.ERROR

    def set_state(self, new_state):
        # IMPLEMENT: change state, but raise ValueError for an illegal transition.
        # Legal: IDLE -> MOVING or CHARGING; MOVING -> IDLE, CHARGING or ERROR;
        # CHARGING -> IDLE; ERROR -> nothing.
        raise NotImplementedError

def make_robot(kind, robot_id, position):
    # IMPLEMENT: factory. A "scout" starts with 60% battery, a "hauler" with 100%.
    # Any other kind raises ValueError.
    raise NotImplementedError

# --- grid
import math

class Grid:
    def __init__(self, width, height, obstacles=None):
        self.width = width
        self.height = height
        self.obstacles = set(obstacles or [])

    def in_bounds(self, cell):
        x, y = cell
        return 0 <= x <= self.width and 0 <= y <= self.height

    def is_free(self, cell):
        return self.in_bounds(cell) and cell not in self.obstacles

    def distance(self, a, b):
        return math.dist(a, b)

    def step_towards(self, current, target):
        x, y = current
        tx, ty = target
        if x != tx:
            x += 1 if tx > x else -1
        elif y != ty:
            y += 1 if ty > y else -1
        nxt = (x, y)
        if not self.is_free(nxt):
            return current
        return nxt

# --- queue
import heapq

class TaskQueue:
    def __init__(self):
        self._heap = []

    def push(self, task):
        heapq.heappush(self._heap, (task.priority, task))

    def pop(self):
        while self._heap:
            _, task = heapq.heappop(self._heap)
            if task.status == TaskStatus.PENDING:
                return task
        return None

    def pending_count(self):
        return sum(1 for _, t in self._heap if t.status == TaskStatus.PENDING)

    def __len__(self):
        return len(self._heap)

# --- policy

class BatteryPolicy:
    COST_PER_CELL = 1.0     # percent per cell moved
    RESERVE = 15.0          # percent that must remain after a trip
    CHARGE_RATE = 10.0      # percent per tick at the charger

    _instance = None

    @classmethod
    def get_instance(cls):
        """Singleton accessor: reuse one shared policy instead of constructing new ones."""
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def trip_cost(self, grid, robot, task):
        return (grid.distance(robot.position, task.pickup)
                + grid.distance(task.pickup, task.dropoff)) * self.COST_PER_CELL

    def can_accept(self, grid, robot, task):
        return robot.battery - self.trip_cost(grid, robot, task) > self.RESERVE

    def needs_charge(self, robot):
        return robot.battery < self.RESERVE

# --- log

class EventLog:
    events = []

    def record(self, tick, kind, **data):
        self.events.append({"tick": tick, "kind": kind, **data})

    def of_kind(self, kind):
        return [e for e in self.events if e["kind"] is kind]

    def events_since(self, tick):
        # IMPLEMENT: a generator yielding the events recorded after `tick`
        raise NotImplementedError

# --- manager

class TaskManager:
    def __init__(self, grid, robots, charger, policy=None, log=None):
        self.grid = grid
        self.robots = {r.id: r for r in robots}
        self.charger = charger
        self.policy = policy or BatteryPolicy()
        self.log = log or EventLog()
        self.queue = TaskQueue()
        self.tasks = {}
        self.tick = 0

    # ---- tasks

    def submit(self, task):
        task.created_at = self.tick
        self.tasks[task.id] = task
        self.queue.push(task)
        self.log.record(self.tick, "submitted", task=task.id)

    def cancel(self, task_id):
        task = self.tasks[task_id]
        task.status = TaskStatus.CANCELLED
        self.log.record(self.tick, "cancelled", task=task_id)

    # ---- dispatching

    def idle_robots(self):
        return [r for r in self.robots.values() if r.is_available]

    def dispatch(self):
        for robot in self.idle_robots():
            task = self.queue.pop()
            if task is None:
                return
            if not self.policy.can_accept(self.grid, robot, task):
                robot.state = RobotState.CHARGING
                continue
            robot.task = task
            robot.state = RobotState.MOVING
            task.status = TaskStatus.ASSIGNED
            self.log.record(self.tick, "assigned", task=task.id, robot=robot.id)

    # ---- simulation

    def step(self):
        self.tick += 1
        self.dispatch()
        for robot in self.robots.values():
            self._update_robot(robot)

    def _update_robot(self, robot):
        if robot.state == RobotState.CHARGING:
            if robot.position != self.charger:
                robot.position = self.grid.step_towards(robot.position, self.charger)
                return
            robot.battery += self.policy.CHARGE_RATE
            if robot.battery >= 100:
                robot.state = RobotState.IDLE
            return

        if robot.state != RobotState.MOVING:
            return

        task = robot.task
        if task.status == TaskStatus.ASSIGNED:
            target = task.pickup
        else:
            target = task.dropoff

        if robot.position == target:
            if task.status == TaskStatus.ASSIGNED:
                task.status = TaskStatus.IN_PROGRESS
                self.log.record(self.tick, "picked_up", task=task.id, robot=robot.id)
            else:
                task.status = TaskStatus.DONE
                robot.task = None
                self.log.record(self.tick, "delivered", task=task.id, robot=robot.id)
            return

        robot.history.append(robot.position)
        robot.position = self.grid.step_towards(robot.position, target)
        robot.battery -= self.policy.COST_PER_CELL
        if robot.battery <= 0:
            robot.state = RobotState.ERROR

    # ---- reporting

    def stats(self, completed=[]):
        for t in self.tasks.values():
            if t.status == TaskStatus.DONE:
                completed.append(t.id)
        waiting = len(self.queue)
        avg_battery = sum(r.battery for r in self.robots.values()) / len(self.robots)
        return {
            "completed": completed,
            "waiting": waiting,
            "avg_battery": round(avg_battery, 1),
        }

if __name__ == "__main__":
    grid = Grid(10, 10, obstacles=[(3, 3), (3, 4), (3, 5)])
    robots = [Robot("r1", (0, 0)), Robot("r2", (9, 9), battery=30)]
    tm = TaskManager(grid, robots, charger=(0, 9))

    tm.submit(Task("t1", priority=1, pickup=(2, 2), dropoff=(8, 8)))
    tm.submit(Task("t2", priority=5, pickup=(5, 5), dropoff=(1, 1)))
    tm.submit(Task("t3", priority=3, pickup=(7, 1), dropoff=(7, 7)))

    for _ in range(40):
        tm.step()

    print(tm.stats())
@@ tests
import inspect

def test_robot_is_available_only_when_idle():
    r = Robot("r1", (0, 0))
    assert r.is_available is True
    r.set_state(RobotState.MOVING)
    assert r.is_available is False

def test_robot_state_transitions_are_validated():
    r = Robot("r1", (0, 0), state=RobotState.CHARGING)
    with raises(ValueError):
        r.set_state(RobotState.MOVING)
    r.set_state(RobotState.IDLE)
    assert r.state == RobotState.IDLE

def test_make_robot_factory_configures_by_kind():
    scout = make_robot("scout", "s1", (0, 0))
    hauler = make_robot("hauler", "h1", (0, 0))
    assert scout.battery == 60.0
    assert hauler.battery == 100.0
    with raises(ValueError):
        make_robot("drone", "d1", (0, 0))

def test_in_bounds_excludes_the_edge():
    g = Grid(5, 5)
    assert g.in_bounds((5, 5)) is False
    assert g.in_bounds((4, 4)) is True

def test_distance_is_manhattan_not_euclidean():
    g = Grid(10, 10)
    assert g.distance((0, 0), (3, 4)) == 7

def test_distance_is_a_staticmethod():
    assert isinstance(Grid.__dict__["distance"], staticmethod)

def test_queue_pops_highest_priority_first():
    q = TaskQueue()
    q.push(Task("low", priority=1, pickup=(0, 0), dropoff=(0, 0)))
    q.push(Task("high", priority=5, pickup=(0, 0), dropoff=(0, 0)))
    assert q.pop().id == "high"

def test_queue_does_not_crash_on_equal_priorities():
    q = TaskQueue()
    q.push(Task("a", priority=3, pickup=(0, 0), dropoff=(0, 0)))
    q.push(Task("b", priority=3, pickup=(0, 0), dropoff=(0, 0)))
    assert {q.pop().id, q.pop().id} == {"a", "b"}

def test_can_accept_allows_exactly_the_reserve_amount():
    grid = Grid(10, 10)
    policy = BatteryPolicy()
    robot = Robot("r1", (0, 0), battery=16.0)      # trip cost 1 cell = 1.0, leaves exactly 15.0
    task = Task("t1", priority=1, pickup=(1, 0), dropoff=(1, 0))
    assert policy.can_accept(grid, robot, task) is True

def test_singleton_accessor_shares_state_which_is_why_taskmanager_does_not_use_it():
    a = BatteryPolicy.get_instance()
    b = BatteryPolicy.get_instance()
    assert a is b
    a.RESERVE = 50.0
    assert b.RESERVE == 50.0
    BatteryPolicy._instance = None   # reset so other tests get a fresh default

def test_event_logs_are_not_shared_between_instances():
    a, b = EventLog(), EventLog()
    a.record(1, "submitted")
    assert list(b.events) == []

def test_event_log_is_bounded():
    log = EventLog(max_history=3)
    for i in range(5):
        log.record(i, "tick")
    assert len(log.events) == 3

def test_of_kind_uses_equality_and_is_lazy():
    log = EventLog()
    log.record(1, "x")
    log.record(2, "y")
    gen = log.of_kind("x")
    assert inspect.isgenerator(gen)
    assert list(gen) == [{"tick": 1, "kind": "x"}]

def test_events_since_is_a_lazy_generator():
    log = EventLog()
    log.record(1, "a")
    log.record(2, "b")
    log.record(3, "c")
    gen = log.events_since(1)
    assert inspect.isgenerator(gen)
    assert [e["kind"] for e in gen] == ["b", "c"]

def test_higher_priority_dispatched_first():
    grid = Grid(10, 10)
    tm = TaskManager(grid, [Robot("r1", (0, 0))], charger=(0, 0))
    tm.submit(Task("low", priority=1, pickup=(1, 0), dropoff=(2, 0)))
    tm.submit(Task("high", priority=5, pickup=(1, 0), dropoff=(2, 0)))
    tm.dispatch()
    assert tm.robots["r1"].task.id == "high"

def test_equal_priorities_do_not_crash():
    grid = Grid(10, 10)
    tm = TaskManager(grid, [Robot("r1", (0, 0)), Robot("r2", (0, 0))], charger=(0, 0))
    tm.submit(Task("a", priority=3, pickup=(1, 0), dropoff=(2, 0)))
    tm.submit(Task("b", priority=3, pickup=(1, 0), dropoff=(2, 0)))
    tm.dispatch()
    assigned = {tm.robots["r1"].task.id, tm.robots["r2"].task.id}
    assert assigned == {"a", "b"}

def test_moving_robot_is_not_treated_as_idle():
    grid = Grid(10, 10)
    tm = TaskManager(grid, [Robot("r1", (0, 0))], charger=(0, 0))
    tm.submit(Task("t1", priority=1, pickup=(5, 0), dropoff=(9, 0)))
    tm.dispatch()
    tm.submit(Task("t2", priority=5, pickup=(1, 0), dropoff=(2, 0)))
    tm.dispatch()
    assert tm.robots["r1"].task.id == "t1"

def test_task_is_requeued_if_a_robot_cannot_afford_it():
    grid = Grid(10, 10)
    tm = TaskManager(grid, [Robot("r1", (0, 0), battery=5.0)], charger=(0, 0))
    tm.submit(Task("t1", priority=1, pickup=(9, 9), dropoff=(0, 9)))
    tm.dispatch()
    assert tm.robots["r1"].state == RobotState.CHARGING
    for _ in range(10):                 # exactly enough ticks to reach 100% (5 + 10*10, capped)
        tm.step()
    assert tm.robots["r1"].battery == 100.0
    assert tm.robots["r1"].state == RobotState.IDLE
    tm.dispatch()
    assert tm.robots["r1"].task is not None and tm.robots["r1"].task.id == "t1"

def test_cancelling_assigned_task_stops_the_robot():
    grid = Grid(10, 10)
    tm = TaskManager(grid, [Robot("r1", (0, 0))], charger=(0, 0))
    tm.submit(Task("t1", priority=1, pickup=(5, 0), dropoff=(9, 0)))
    tm.dispatch()
    tm.cancel("t1")
    for _ in range(3):
        tm.step()
    assert tm.robots["r1"].state == RobotState.IDLE
    assert tm.robots["r1"].task is None

def test_low_battery_robot_is_sent_to_charge_not_crashed():
    grid = Grid(10, 10)
    tm = TaskManager(grid, [Robot("r1", (0, 0), battery=5.0)], charger=(0, 0))
    tm.submit(Task("t1", priority=1, pickup=(9, 9), dropoff=(0, 9)))
    tm.dispatch()
    assert tm.robots["r1"].state == RobotState.CHARGING
    assert tm.robots["r1"].task is None

def test_charging_caps_at_100():
    grid = Grid(10, 10)
    robot = Robot("r1", (0, 0), battery=95.0, state=RobotState.CHARGING)
    tm = TaskManager(grid, [robot], charger=(0, 0))
    tm.step()
    assert robot.battery == 100.0

def test_cannot_submit_duplicate_task_id():
    grid = Grid(10, 10)
    tm = TaskManager(grid, [Robot("r1", (0, 0))], charger=(0, 0))
    tm.submit(Task("t1", priority=1, pickup=(1, 0), dropoff=(2, 0)))
    with raises(ValueError):
        tm.submit(Task("t1", priority=2, pickup=(3, 0), dropoff=(4, 0)))

def test_cancel_unknown_task_raises_clear_error():
    grid = Grid(10, 10)
    tm = TaskManager(grid, [Robot("r1", (0, 0))], charger=(0, 0))
    with raises(KeyError):
        tm.cancel("nope")

def test_stats_with_no_robots_does_not_crash():
    grid = Grid(10, 10)
    tm = TaskManager(grid, [], charger=(0, 0))
    assert tm.stats()["avg_battery"] == 0.0

def test_stats_completed_list_is_not_shared_across_calls():
    grid = Grid(10, 10)
    tm = TaskManager(grid, [Robot("r1", (0, 0))], charger=(0, 0))
    tm.submit(Task("t1", priority=1, pickup=(0, 0), dropoff=(0, 0)))
    tm.dispatch()
    tm.step()
    tm.step()
    first = tm.stats()
    second = tm.stats()
    assert first["completed"] == second["completed"] == ["t1"]

def test_waiting_count_ignores_cancelled_tasks():
    grid = Grid(10, 10)
    tm = TaskManager(grid, [], charger=(0, 0))
    tm.submit(Task("t1", priority=1, pickup=(1, 0), dropoff=(2, 0)))
    tm.submit(Task("t2", priority=1, pickup=(1, 0), dropoff=(2, 0)))
    tm.cancel("t1")
    assert tm.stats()["waiting"] == 1

def test_two_robots_cannot_claim_the_same_cell_in_one_tick():
    grid = Grid(10, 10)
    r1 = Robot("r1", (0, 0))
    r2 = Robot("r2", (2, 0))
    tm = TaskManager(grid, [r1, r2], charger=(0, 9))
    tm.submit(Task("t1", priority=1, pickup=(1, 0), dropoff=(5, 0)))
    tm.submit(Task("t2", priority=1, pickup=(1, 0), dropoff=(5, 0)))
    tm.step()
    assert r1.position == (1, 0)
    assert r2.position == (2, 0)

def test_two_robots_cannot_swap_places_in_one_tick():
    grid = Grid(10, 10)
    r1 = Robot("r1", (0, 0))
    r2 = Robot("r2", (1, 0))
    tm = TaskManager(grid, [r1, r2], charger=(0, 9))
    tm.submit(Task("t1", priority=1, pickup=(1, 0), dropoff=(5, 0)))
    tm.submit(Task("t2", priority=1, pickup=(0, 0), dropoff=(5, 0)))
    tm.step()
    assert {r1.position, r2.position} == {(0, 0), (1, 0)}
    assert r1.position != r2.position
@@ solution
"""Warehouse robot task manager.

Robots move on a grid (one cell per tick, horizontal or vertical moves only),
pick up tasks, deliver them, and recharge at a charger.
Higher task priority = more urgent.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum

# --- models

class TaskStatus(Enum):
    PENDING = "pending"
    ASSIGNED = "assigned"
    IN_PROGRESS = "in_progress"
    DONE = "done"
    CANCELLED = "cancelled"

class RobotState(Enum):
    IDLE = "idle"
    MOVING = "moving"
    CHARGING = "charging"
    ERROR = "error"

# State pattern: only these transitions are legal
ALLOWED_TRANSITIONS = {
    RobotState.IDLE: {RobotState.MOVING, RobotState.CHARGING},
    RobotState.MOVING: {RobotState.IDLE, RobotState.CHARGING, RobotState.ERROR},
    RobotState.CHARGING: {RobotState.IDLE},
    RobotState.ERROR: set(),
}

@dataclass
class Task:
    id: str
    priority: int
    pickup: tuple
    dropoff: tuple
    status: TaskStatus = TaskStatus.PENDING
    created_at: int = 0

@dataclass
class Robot:
    id: str
    position: tuple
    battery: float = 100.0
    state: RobotState = RobotState.IDLE
    task: "Task | None" = None
    history: list = field(default_factory=list)

    @property
    def is_available(self):
        return self.state == RobotState.IDLE     # fix

    def set_state(self, new_state):
        if new_state not in ALLOWED_TRANSITIONS[self.state]:
            raise ValueError(f"illegal transition: {self.state} -> {new_state}")
        self.state = new_state

def make_robot(kind, robot_id, position):
    """Factory: centralises how each robot 'kind' gets configured, instead of
    scattering keyword arguments everywhere a robot is constructed."""
    profiles = {
        "scout": {"battery": 60.0},
        "hauler": {"battery": 100.0},
    }
    if kind not in profiles:
        raise ValueError(f"unknown robot kind: {kind!r}")
    return Robot(robot_id, position, **profiles[kind])

# --- grid

class Grid:
    def __init__(self, width, height, obstacles=None):
        self.width = width
        self.height = height
        self.obstacles = set(obstacles or [])

    def in_bounds(self, cell):
        x, y = cell
        return 0 <= x < self.width and 0 <= y < self.height   # fix: < not <=

    def is_free(self, cell):
        return self.in_bounds(cell) and cell not in self.obstacles

    @staticmethod
    def distance(a, b):
        return abs(a[0] - b[0]) + abs(a[1] - b[1])   # fix: Manhattan, matches real moves; doesn't need self

    def step_towards(self, current, target):
        x, y = current
        tx, ty = target
        if x != tx:
            x += 1 if tx > x else -1
        elif y != ty:
            y += 1 if ty > y else -1
        nxt = (x, y)
        if not self.is_free(nxt):
            return current
        return nxt

# --- queue
import heapq
import itertools

class TaskQueue:
    def __init__(self):
        self._heap = []
        self._counter = itertools.count()   # fix: tie-breaker, avoids comparing Tasks

    def push(self, task):
        heapq.heappush(self._heap, (-task.priority, next(self._counter), task))   # fix: max-priority first

    def pop(self):
        while self._heap:
            *_, task = heapq.heappop(self._heap)
            if task.status == TaskStatus.PENDING:
                return task
        return None

    def pending_count(self):
        return sum(1 for *_, t in self._heap if t.status == TaskStatus.PENDING)

    def __len__(self):
        return len(self._heap)

# --- policy

class BatteryPolicy:
    COST_PER_CELL = 1.0     # percent per cell moved
    RESERVE = 15.0          # percent that must remain after a trip
    CHARGE_RATE = 10.0      # percent per tick at the charger

    _instance = None

    @classmethod
    def get_instance(cls):
        """Singleton accessor: reuse one shared policy instead of constructing new ones.
        Notice TaskManager takes `policy` via its constructor instead of calling this —
        that's deliberate: a Singleton's shared state is exactly what would make two
        unrelated managers (or two tests) interfere with each other. Constructor
        injection gives the same "just one, used consistently" benefit without it."""
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def trip_cost(self, grid, robot, task):
        return (grid.distance(robot.position, task.pickup)
                + grid.distance(task.pickup, task.dropoff)) * self.COST_PER_CELL

    def can_accept(self, grid, robot, task):
        return robot.battery - self.trip_cost(grid, robot, task) >= self.RESERVE   # fix

    def needs_charge(self, robot):
        return robot.battery < self.RESERVE

# --- log
from collections import deque

class EventLog:
    def __init__(self, max_history=500):
        self.events = deque(maxlen=max_history)   # fix: instance attribute, bounded

    def record(self, tick, kind, **data):
        self.events.append({"tick": tick, "kind": kind, **data})

    def of_kind(self, kind):
        return (e for e in self.events if e["kind"] == kind)   # fix: == not is, and lazy

    def events_since(self, tick):
        """Yield events strictly after `tick`, lazily, in recorded order."""
        for e in self.events:
            if e["tick"] > tick:
                yield e

# --- manager

class TaskManager:
    def __init__(self, grid, robots, charger, policy=None, log=None):
        self.grid = grid
        self.robots = {r.id: r for r in robots}
        self.charger = charger
        self.policy = policy or BatteryPolicy()
        self.log = log or EventLog()
        self.queue = TaskQueue()
        self.tasks = {}
        self.tick = 0

    # ---- tasks

    def submit(self, task):
        if task.id in self.tasks:                                    # fix: no silent overwrite
            raise ValueError(f"task {task.id} already exists")
        task.created_at = self.tick
        self.tasks[task.id] = task
        self.queue.push(task)
        self.log.record(self.tick, "submitted", task=task.id)

    def cancel(self, task_id):
        if task_id not in self.tasks:                                # fix: clear error
            raise KeyError(f"no such task: {task_id}")
        task = self.tasks[task_id]
        task.status = TaskStatus.CANCELLED
        self.log.record(self.tick, "cancelled", task=task_id)

    # ---- dispatching

    def idle_robots(self):
        return [r for r in self.robots.values() if r.is_available]

    def dispatch(self):
        for robot in self.idle_robots():
            if self.policy.needs_charge(robot):                      # fix: needs_charge is used
                robot.set_state(RobotState.CHARGING)
                continue
            task = self.queue.pop()
            if task is None:
                return
            if not self.policy.can_accept(self.grid, robot, task):
                self.queue.push(task)                                # fix: don't lose the task
                robot.set_state(RobotState.CHARGING)
                continue
            robot.task = task
            robot.set_state(RobotState.MOVING)
            task.status = TaskStatus.ASSIGNED
            self.log.record(self.tick, "assigned", task=task.id, robot=robot.id)

    # ---- simulation

    def step(self):
        self.tick += 1
        self.dispatch()
        self._move_all()
        for robot in self.robots.values():
            self._after_move(robot)

    def _is_moving_this_tick(self, robot):
        if robot.state == RobotState.CHARGING:
            return robot.position != self.charger
        if robot.state == RobotState.MOVING:
            return robot.task.status != TaskStatus.CANCELLED
        return False

    def _task_target(self, robot):
        task = robot.task
        return task.pickup if task.status == TaskStatus.ASSIGNED else task.dropoff

    def _next_cell(self, robot):
        target = self.charger if robot.state == RobotState.CHARGING else self._task_target(robot)
        return self.grid.step_towards(robot.position, target)

    def _move_all(self):
        """Two-phase move: decide where everyone wants to go, resolve same-cell and
        head-on swap conflicts, then commit — nobody moves before every conflict is known."""
        active = [r for r in self.robots.values() if self._is_moving_this_tick(r)]
        intents = {r.id: self._next_cell(r) for r in active}
        before = {r.id: r.position for r in active}

        blocked = set()
        dest_owner = {}
        for rid, nxt in intents.items():
            if nxt == before[rid]:
                continue
            if nxt in dest_owner:
                blocked.add(rid)                      # first robot to claim a cell keeps it
            else:
                dest_owner[nxt] = rid
        for rid, nxt in intents.items():
            for other_id, other_nxt in intents.items():
                if other_id != rid and other_nxt == before[rid] and nxt == before[other_id]:
                    blocked.add(rid)                  # head-on swap: neither gets to pass through

        for robot in active:
            nxt = intents[robot.id]
            if robot.id in blocked or nxt == robot.position:
                continue
            robot.history.append(robot.position)
            robot.position = nxt
            if robot.state == RobotState.MOVING:
                robot.battery -= self.policy.COST_PER_CELL
                if robot.battery <= 0:
                    robot.set_state(RobotState.ERROR)

    def _after_move(self, robot):
        if robot.state == RobotState.CHARGING:
            if robot.position == self.charger:
                robot.battery = min(100.0, robot.battery + self.policy.CHARGE_RATE)   # fix: cap at 100
                if robot.battery >= 100:
                    robot.set_state(RobotState.IDLE)
            return

        if robot.state != RobotState.MOVING:
            return

        task = robot.task
        if task.status == TaskStatus.CANCELLED:                      # fix: stop on cancel
            robot.task = None
            robot.set_state(RobotState.IDLE)
            return

        target = self._task_target(robot)
        if robot.position == target:
            if task.status == TaskStatus.ASSIGNED:
                task.status = TaskStatus.IN_PROGRESS
                self.log.record(self.tick, "picked_up", task=task.id, robot=robot.id)
            else:
                task.status = TaskStatus.DONE
                robot.task = None
                robot.set_state(RobotState.IDLE)                        # fix: the crash
                self.log.record(self.tick, "delivered", task=task.id, robot=robot.id)

    # ---- reporting

    def stats(self):
        completed = [t.id for t in self.tasks.values() if t.status == TaskStatus.DONE]   # fix: no mutable default
        waiting = self.queue.pending_count()                          # fix: ignore cancelled entries
        avg_battery = (sum(r.battery for r in self.robots.values()) / len(self.robots)
                       if self.robots else 0.0)                       # fix: no robots -> 0.0
        return {
            "completed": completed,
            "waiting": waiting,
            "avg_battery": round(avg_battery, 1),
        }

if __name__ == "__main__":
    grid = Grid(10, 10, obstacles=[(3, 3), (3, 4), (3, 5)])
    robots = [Robot("r1", (0, 0)), Robot("r2", (9, 9), battery=30)]
    tm = TaskManager(grid, robots, charger=(0, 9))

    tm.submit(Task("t1", priority=1, pickup=(2, 2), dropoff=(8, 8)))
    tm.submit(Task("t2", priority=5, pickup=(5, 5), dropoff=(1, 1)))
    tm.submit(Task("t3", priority=3, pickup=(7, 1), dropoff=(7, 7)))

    for _ in range(40):
        tm.step()

    print(tm.stats())
@@ hint
- `Robot.is_available` checks `!= ERROR` — does that correctly exclude `MOVING` and `CHARGING` robots?
- `Grid.in_bounds` uses `<=` — what's the largest valid index for a grid of `width` cells?
- Robots only move one axis at a time — is straight-line (`math.dist`) distance the real travel cost?
- `TaskQueue.push` stores `(task.priority, task)` — which end of a min-heap does the *highest* priority need to be at?
- `BatteryPolicy.can_accept` — re-read "at least X remaining," then check whether `>` or `>=` matches that.
- `EventLog.events = []` is defined on the class, not in `__init__` — what does that mean for two different instances?
- `of_kind` compares with `is` — when does that silently do the wrong thing?
- `submit` doesn't check whether the id already exists — what happens to the first task?
- In `dispatch`, if `can_accept` fails, is the task ever seen again?
- After `robot.battery += CHARGE_RATE`, can it go over 100?
- What happens to a robot whose task is cancelled mid-delivery? Trace `_update_robot` by hand.
- After a robot delivers its task, does anything set it back to `RobotState.IDLE`?
- `stats(self, completed=[])` — familiar bug?
- `len(self.queue)` counts *every* heap entry — including ones that are no longer pending?
- Two robots both want to move into the same cell this tick — if you resolve conflicts one robot at a time, can the "loser" end up overlapping a robot that already moved?
- `Robot.set_state` + `ALLOWED_TRANSITIONS` — which current states are allowed to become `MOVING`?
@@ notes
**Issues in priority order:** (1) wrong result: `is_available` checks `!= ERROR`, so `MOVING`/`CHARGING` robots are treated as idle and get double-booked; (2) wrong result: `in_bounds` allows `x == width`, one cell past the edge; (3) wrong result: Euclidean distance instead of Manhattan; (4) crash/wrong result: the heap has no negation (lowest priority popped first) and no tie-breaker (crashes on equal priorities, since `Task` has no `<`); (5) wrong result: `can_accept` uses `>` instead of `>=`; (6) wrong result: `EventLog.events` is a class attribute shared by every instance; (7) wrong result: `of_kind` uses `is` instead of `==`; (8) wrong result: `submit` silently overwrites a duplicate id; (9) crash: `cancel` on an unknown id raises a bare `KeyError`; (10) wrong result: `dispatch` never checks `needs_charge`, and loses a task forever if a robot can't afford it; (11) wrong result: charging can overshoot 100%; (12) stuck robot: a cancelled task's robot never returns to `IDLE`; (13) crash: a delivered robot is never set back to `IDLE`, so it tries to move towards a `None` task next tick; (14) latent: `stats(self, completed=[])` mutable default, plus it crashes with zero robots and ignores cancelled tasks in the waiting count.

**Data structure:** an unbounded list is a slow memory leak waiting to happen in anything long-running — `deque(maxlen=...)` bounds it for free. The cell-reservation system is the same idea applied to *this tick's moves*: a `set` of claimed destinations (plus a symmetric swap check) is far cheaper than comparing every robot against every other robot, and it's recomputed fresh every tick rather than growing forever.

**OOP/design:** `Robot.set_state()` + `ALLOWED_TRANSITIONS` is the State pattern — invalid transitions raise instead of silently corrupting the simulation. `make_robot()` is a Factory — robot "kinds" are configured in one place instead of scattered keyword arguments. `Grid.distance()` never touched `self`, so it's a `@staticmethod`. Contrast with `BatteryPolicy.get_instance`, a `@classmethod` because it needs `cls`.

**Pythonic/testing:** `of_kind`/`events_since` as generators mean a caller can stop early without the log ever materialising a full list. `BatteryPolicy.get_instance()` is real, working Singleton code — and its own test demonstrates exactly why `TaskManager` doesn't use it.
@@@
```
