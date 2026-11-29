# Mock interview day

Today is the real thing: three full 60-minute sessions, one per sitting, under interview conditions, easiest first. Each mock gives you an unfamiliar codebase. You read it, explain it, find and fix the bugs in priority order, test, and summarise. Press **Check** to run the hidden test suite, but only once you think you're done, the way you'd hand in work to an interviewer.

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

## Self-score checklist

Score yourself after each mock. Anything unticked is what you practise next.

- [ ] I read everything before editing
- [ ] I prioritised: crashes → wrong results → design
- [ ] I ran the code after each change
- [ ] I explained my choices out loud
- [ ] I wrote at least 3 tests of my own
- [ ] I gave a clear summary at the end
- [ ] All hidden checks passed within 60 minutes

## Mock interviews (60 min each)

Work through them in order: easiest first, hardest last.

```drill
@@ title Mock interviews
title: Mock 1 · Robot task scheduler
kind: mock
time: 60 min
timer: 60
file: scheduler.py
@@ prompt
**Context:** robots deliver tasks from a pickup point to a dropoff point. Higher priority = more urgent. Each metre costs **0.5% battery**, and a robot must keep **at least 10%** after a trip.

**Expected behaviour**

- `pending()` returns pending tasks, most urgent first (ties: order added).
- `assign_all()` gives each pending task, in that order, to the **idle** robot with the lowest trip cost that can afford it, and returns a list of `(robot_id, task_id)`.
- `complete(robot_id)` drains the battery for the trip, moves the robot to the dropoff, marks the task `"done"` and makes the robot idle. It raises `ValueError` if the robot has no task.
- Separate `Scheduler` objects never share tasks.

**Your tasks**

1. Find, prioritise and fix the issues.
2. Write your own tests for: priority order, low battery, no idle robots, completing a task.
3. **Extension:** make the assignment rule pluggable (nearest robot vs highest battery).
@@ followup
<details><summary>What happens with 10,000 tasks and 500 robots? How would you speed it up?</summary>

`assign_all` is O(T × R). Keep a heap of pending tasks instead of re-sorting, keep a set of idle robots, and use a spatial index (grid buckets) to find nearby robots without scanning all of them.
</details>

<details><summary>Why is <code>status</code> as a string a problem?</summary>

Typos (`"asigned"`) fail silently, and the set of valid values isn't documented. An `Enum` makes invalid states impossible and lets you define allowed transitions.
</details>

<details><summary>How would you make sure two robots never get the same task?</summary>

Assignment happens in one place, and the task's status changes in the same step. With concurrency, add a lock around `assign_all` or use an atomic compare-and-set in the database (`UPDATE ... WHERE status = 'pending'`).
</details>

<details><summary>Which design pattern fits "make the assignment rule pluggable"?</summary>

Strategy: inject a `choose(candidates, task)` callable (or an object with that method) instead of hardcoding "lowest trip cost" inside `assign_all`. The caller picks the strategy; `Scheduler` just calls it.
</details>
@@ starter
from dataclasses import dataclass
import math

# --------------------------------------------------------------------- models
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

# ----------------------------------------------------------------- scheduler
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
def fleet():
    return Scheduler([Robot("R1", (0, 0), 80), Robot("R2", (10, 0), 50)])

def test_schedulers_do_not_share_tasks():
    a = Scheduler([])
    a.add_task(Task("T1", 1, (0, 0), (1, 0)))
    assert Scheduler([]).tasks == []

def test_pending_is_sorted_most_urgent_first():
    s = fleet()
    for tid, prio in [("A", 1), ("B", 5), ("C", 3), ("D", 5)]:
        s.add_task(Task(tid, prio, (0, 0), (1, 0)))
    assert [t.id for t in s.pending()] == ["B", "D", "C", "A"]

def test_urgent_task_gets_cheapest_robot():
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
    assert task.status == "done"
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
@@ solution
from dataclasses import dataclass
from typing import Optional
import math

BATTERY_PER_METRE = 0.5
MIN_BATTERY_AFTER_TRIP = 10

# --------------------------------------------------------------------- models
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
    current_task: Optional[Task] = None

# ----------------------------------------------------------------- scheduler
class Scheduler:
    def __init__(self, robots, tasks=None):
        self.robots = {r.id: r for r in robots}
        self.tasks = list(tasks) if tasks else []           # no shared default

    def add_task(self, task):
        self.tasks.append(task)

    def pending(self):
        pending = [t for t in self.tasks if t.status == "pending"]
        return sorted(pending, key=lambda t: t.priority, reverse=True)   # sort() returned None

    def trip_cost(self, robot, task):
        to_pickup = math.dist(robot.position, task.pickup)
        delivery = math.dist(task.pickup, task.dropoff)
        return to_pickup + delivery

    def can_do(self, robot, task):
        remaining = robot.battery - self.trip_cost(robot, task) * BATTERY_PER_METRE
        return remaining >= MIN_BATTERY_AFTER_TRIP                         # "at least 10%"

    def assign_all(self):
        assigned = []
        for task in self.pending():
            candidates = [r for r in self.robots.values()
                          if r.current_task is None and self.can_do(r, task)]
            if not candidates:
                continue
            best = min(candidates, key=lambda r: self.trip_cost(r, task))
            best.current_task = task
            task.status = "assigned"
            assigned.append((best.id, task.id))
        return assigned

    def complete(self, robot_id):
        robot = self.robots[robot_id]
        task = robot.current_task
        if task is None:
            raise ValueError(f"robot {robot_id} has no task")
        robot.battery -= self.trip_cost(robot, task) * BATTERY_PER_METRE
        robot.position = task.dropoff
        task.status = "done"
        robot.current_task = None                                          # robot is idle again

s = Scheduler([Robot("R1", (0, 0), 80), Robot("R2", (10, 0), 50)])
s.add_task(Task("T1", 2, (1, 0), (5, 0)))
s.add_task(Task("T2", 5, (9, 0), (9, 4)))
print(s.assign_all())
@@ hint
- What does `list.sort()` actually return?
- What should `complete()` do if the robot has no task?
- After `complete()` runs, is the robot usable again?
- Re-read "at least 10%" — does `>` match that?
- What happens if you create two `Scheduler()` objects without passing `tasks`?
@@ notes
**Issues in priority order:** (1) crash: `pending()` returns `None` because `list.sort()` returns `None`; (2) crash: `complete()` on an idle robot raises `AttributeError` instead of a clear `ValueError`; (3) wrong result: the robot is never freed (`current_task` isn't reset); (4) wrong result: `> 10` contradicts "at least 10%"; (5) latent: mutable default `tasks=[]`; (6) design: `current_task: Task = None` should be `Optional[Task]`, magic numbers should be named constants, and status strings should be an `Enum`.

**Extension:** accept `choose=lambda candidates, task: ...` in `__init__` (default: lowest trip cost) and call it in `assign_all` (Strategy pattern).
@@@
title: Mock 2 · Inventory and order picking
kind: mock
time: 60 min
timer: 60
file: inventory.py
@@ prompt
**Context:** a warehouse reserves stock for orders, then robots pick it. Reserved stock can't be promised to another order.

**Expected behaviour**

- Separate `Inventory()` objects never share stock.
- `available(sku)` = stock − reserved; unknown SKUs have `0` available.
- `can_fulfil(order)` is `True` only if **every** line is fully available.
- `reserve(order)`: only `"open"` orders; `ValueError` if it can't be fulfilled. Reservations for the same SKU **add up**. Status becomes `"reserved"`.
- `pick(order)`: only `"reserved"` orders (`ValueError` otherwise). Removes the items from stock **and** releases the reservation. Status becomes `"picked"`.
- `cancel(order)`: only `"reserved"` orders (`ValueError` otherwise). Releases the reservation. Status becomes `"cancelled"`.
- `low_stock(threshold=5)`: **sorted** SKUs whose **available** quantity is below the threshold.

**Your tasks**

1. Find, prioritise and fix the issues.
2. Write tests for: double reservation, picking, cancelling, low stock.
3. **Extension:** add `restock(sku, qty)` and make `reserve` all-or-nothing even if an exception happens halfway.
@@ followup
<details><summary>Two pickers reserve the last item at the same moment. What goes wrong and how do you fix it?</summary>

Both see `available >= qty` before either writes: a race condition. Make check-and-reserve atomic with a lock, or a single conditional database update (`UPDATE stock SET reserved = reserved + q WHERE qty - reserved >= q`).
</details>

<details><summary>How would you keep an audit trail?</summary>

Record every change as an event (`reserved`, `picked`, `cancelled`) in an append-only log. You can rebuild state from it and debug disputes. The Observer pattern fits: the inventory publishes events and a logger subscribes.
</details>

<details><summary>What if different customers needed different fulfilment priority rules (first-come-first-served vs largest-order-first)? How would you support that without an if/elif chain?</summary>

The Strategy pattern: pass in a `policy` object (or function) that picks which pending reservation to fulfil first, instead of hardcoding one rule inside `reserve`. New policies plug in without touching `Inventory`.
</details>

<details><summary>Why might <code>reserve</code> leave things half-done, and how do you prevent it?</summary>

If an exception happens partway through the loop, some SKUs are reserved and others aren't. Validate everything first (as `can_fulfil` does), then apply. Or build the new state in a copy and swap it in at the end.
</details>

<details><summary>Why keep <code>reserved</code> as a separate dict instead of just subtracting from <code>stock</code> directly?</summary>

Subtracting immediately would lose the distinction between "on the shelf" and "promised to someone." Keeping two dicts (`stock`, `reserved`) means `available()` is just a subtraction, `pick()` can finalise a reservation without guessing, and cancelling only touches `reserved`, never `stock`.
</details>
@@ starter
from dataclasses import dataclass

# --------------------------------------------------------------------- models
@dataclass
class Order:
    id: str
    items: dict            # sku -> quantity
    status: str = "open"

# -------------------------------------------------------------------- stock
class Inventory:
    def __init__(self, stock={}):
        self.stock = stock          # sku -> quantity on the shelf
        self.reserved = {}          # sku -> quantity promised to orders

    def available(self, sku):
        return self.stock[sku] - self.reserved.get(sku, 0)

    def can_fulfil(self, order):
        for sku, qty in order.items.items():
            if self.available(sku) > qty:
                return True
        return False

    def reserve(self, order):
        if not self.can_fulfil(order):
            raise ValueError(f"cannot fulfil {order.id}")
        for sku, qty in order.items.items():
            self.reserved[sku] = qty
        order.status = "reserved"

    def pick(self, order):
        for sku, qty in order.items.items():
            self.stock[sku] -= qty
        order.status = "picked"

    def cancel(self, order):
        for sku, qty in order.items.items():
            self.reserved[sku] -= qty
        order.status = "cancelled"

    def low_stock(self, threshold=5):
        return [sku for sku, qty in self.stock.items() if qty < threshold]

inv = Inventory({"bolt": 10, "nut": 4})
o1 = Order("O1", {"bolt": 6})
o2 = Order("O2", {"bolt": 3, "nut": 5})
inv.reserve(o1)
print(inv.can_fulfil(o2))   # expected False: there are only 4 nuts
@@ tests
def test_inventories_do_not_share_stock():
    a = Inventory()
    a.stock["x"] = 1
    assert Inventory().stock == {}

def test_unknown_sku_has_zero_available():
    assert Inventory({"a": 1}).available("zzz") == 0

def test_can_fulfil_exact_quantity():
    assert Inventory({"a": 2}).can_fulfil(Order("O1", {"a": 2})) is True

def test_can_fulfil_checks_every_line():
    inv = Inventory({"a": 5, "b": 0})
    assert inv.can_fulfil(Order("O1", {"a": 1, "b": 1})) is False

def test_reservations_add_up():
    inv = Inventory({"a": 5})
    inv.reserve(Order("O1", {"a": 2}))
    inv.reserve(Order("O2", {"a": 2}))
    assert inv.available("a") == 1
    with raises(ValueError):
        inv.reserve(Order("O3", {"a": 2}))

def test_cannot_reserve_twice():
    inv = Inventory({"a": 5})
    o = Order("O1", {"a": 1})
    inv.reserve(o)
    with raises(ValueError):
        inv.reserve(o)
    assert inv.available("a") == 4

def test_pick_reduces_stock_and_releases_reservation():
    inv = Inventory({"a": 5})
    o = Order("O1", {"a": 2})
    inv.reserve(o)
    inv.pick(o)
    assert o.status == "picked" and inv.stock["a"] == 3 and inv.available("a") == 3

def test_pick_requires_reservation():
    inv = Inventory({"a": 5})
    with raises(ValueError):
        inv.pick(Order("O1", {"a": 2}))
    assert inv.stock["a"] == 5

def test_cancel_releases_reservation():
    inv = Inventory({"a": 5})
    o = Order("O1", {"a": 2})
    inv.reserve(o)
    inv.cancel(o)
    assert o.status == "cancelled" and inv.available("a") == 5

def test_cancel_requires_reservation():
    inv = Inventory({"a": 5})
    with raises(ValueError):
        inv.cancel(Order("O1", {"a": 2}))
    assert inv.available("a") == 5

def test_low_stock_uses_available_and_is_sorted():
    inv = Inventory({"b": 10, "a": 3, "c": 6})
    inv.reserve(Order("O1", {"c": 3}))
    assert inv.low_stock() == ["a", "c"]
@@ solution
from dataclasses import dataclass

# --------------------------------------------------------------------- models
@dataclass
class Order:
    id: str
    items: dict            # sku -> quantity
    status: str = "open"

# -------------------------------------------------------------------- stock
class Inventory:
    def __init__(self, stock=None):
        self.stock = dict(stock) if stock else {}     # own copy, no shared default
        self.reserved = {}

    def available(self, sku):
        return self.stock.get(sku, 0) - self.reserved.get(sku, 0)

    def can_fulfil(self, order):
        return all(self.available(sku) >= qty for sku, qty in order.items.items())

    def reserve(self, order):
        if order.status != "open":
            raise ValueError(f"order {order.id} is {order.status}, not open")
        if not self.can_fulfil(order):
            raise ValueError(f"cannot fulfil {order.id}")
        for sku, qty in order.items.items():
            self.reserved[sku] = self.reserved.get(sku, 0) + qty
        order.status = "reserved"

    def pick(self, order):
        self._require_reserved(order)
        for sku, qty in order.items.items():
            self.stock[sku] -= qty
        self._release(order)
        order.status = "picked"

    def cancel(self, order):
        self._require_reserved(order)
        self._release(order)
        order.status = "cancelled"

    def low_stock(self, threshold=5):
        return sorted(sku for sku in self.stock if self.available(sku) < threshold)

    def _require_reserved(self, order):
        if order.status != "reserved":
            raise ValueError(f"order {order.id} is {order.status}, not reserved")

    def _release(self, order):
        for sku, qty in order.items.items():
            self.reserved[sku] -= qty

inv = Inventory({"bolt": 10, "nut": 4})
o1 = Order("O1", {"bolt": 6})
o2 = Order("O2", {"bolt": 3, "nut": 5})
inv.reserve(o1)
print(inv.can_fulfil(o2))
@@ hint
- Does `available()` work for a SKU that's never been stocked?
- `can_fulfil` loops over every item — does it check all of them, or stop at the first?
- `reserve` sets `self.reserved[sku] = qty` — what happens the second time the same SKU is reserved?
- Does `pick` undo the reservation it's fulfilling?
- Can you `cancel()` an order that was never reserved? What should that do?
- `low_stock` reads `self.stock` directly — should it account for what's already reserved?
@@ notes
**Issues in priority order:** (1) crash: `available` raises `KeyError` for unknown SKUs; (2) wrong result: `can_fulfil` returns `True` after the first line and uses `>` instead of `>=`; (3) wrong result: `reserve` overwrites reservations instead of adding; (4) wrong result: `pick` never releases the reservation, so stock is double-counted; (5) state: `pick`/`cancel`/`reserve` don't check the order's status, so cancelling an unreserved order makes reservations negative; (6) wrong result: `low_stock` ignores reservations and isn't sorted; (7) latent: mutable default `stock={}`.
@@@
title: Mock 3 · Warehouse robot task manager
kind: mock
time: 60 min
timer: 60
difficulty: hard
file: warehouse.py
@@ prompt
**Context:** robots move on a grid, pick up tasks, deliver them, and recharge at a charger. Higher task priority = more urgent.

**Expected behaviour**

- `submit(task)` queues a task; `cancel(task_id)` marks it cancelled.
- `dispatch()` gives each **idle** robot the highest-priority pending task it can afford (battery-wise), ties broken by submission order. A robot that can't afford any task, or is low on battery, goes to charge instead.
- `step()` advances the simulation by one tick: dispatch, then move every robot one cell towards its target (pickup, then dropoff), draining battery per cell moved.
- A robot that delivers a task becomes idle again. A robot whose task is cancelled stops and becomes idle. Charging stops at 100% battery.
- `stats()` reports completed task ids, how many tasks are still waiting, and the fleet's average battery.

**Your tasks**

1. Run it. Find why it crashes, then keep going: it has many more problems.
2. List the issues in priority order before fixing.
3. Fix the top 6-8. Run after each fix.
4. Tests: priority order, equal priorities, cancelling an assigned task, a robot with low battery.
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

Make the "which idle robot gets this task" choice pluggable: inject a `choose(candidates, task)` callable instead of hardcoding "first idle robot" (the Strategy pattern).
</details>

<details><summary>Two robots are about to occupy the same cell on the same tick. How would you check for that without simulating every pair of robots every tick?</summary>

Reserve a cell for the tick the robot plans to be there, similar to time-windowed reservations: each robot claims `(cell, tick)`, and a claim fails if that `(cell, tick)` is already taken. Checking a fixed-size reservation set per tick is far cheaper than comparing every robot against every other robot.
</details>

<details><summary>What's good about this design?</summary>

Enums make invalid states hard to represent, dataclasses keep the models terse, and the battery policy is injected rather than hardcoded, so it's easy to swap or test in isolation.
</details>
@@ starter
"""Warehouse robot task manager.

Robots move on a grid (one cell per tick, horizontal or vertical moves only),
pick up tasks, deliver them, and recharge at a charger.
Higher task priority = more urgent.
"""
from __future__ import annotations

import heapq
import math
from dataclasses import dataclass, field
from enum import Enum

# --------------------------------------------------------------------- models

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

# ----------------------------------------------------------------------- grid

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

# ---------------------------------------------------------------------- queue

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

    def __len__(self):
        return len(self._heap)

# --------------------------------------------------------------------- policy

class BatteryPolicy:
    COST_PER_CELL = 1.0     # percent per cell moved
    RESERVE = 15.0          # percent that must remain after a trip
    CHARGE_RATE = 10.0      # percent per tick at the charger

    def trip_cost(self, grid, robot, task):
        return (grid.distance(robot.position, task.pickup)
                + grid.distance(task.pickup, task.dropoff)) * self.COST_PER_CELL

    def can_accept(self, grid, robot, task):
        return robot.battery - self.trip_cost(grid, robot, task) >= self.RESERVE

    def needs_charge(self, robot):
        return robot.battery < self.RESERVE

# ------------------------------------------------------------------------ log

class EventLog:
    events = []

    def record(self, tick, kind, **data):
        self.events.append({"tick": tick, "kind": kind, **data})

    def of_kind(self, kind):
        return [e for e in self.events if e["kind"] is kind]

# -------------------------------------------------------------------- manager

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
        return [r for r in self.robots.values() if r.state == RobotState.IDLE]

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

def test_event_logs_are_not_shared_between_managers():
    grid = Grid(10, 10)
    a = TaskManager(grid, [Robot("r1", (0, 0))], charger=(0, 0))
    a.submit(Task("t1", priority=1, pickup=(1, 0), dropoff=(2, 0)))
    b = TaskManager(grid, [Robot("r2", (0, 0))], charger=(0, 0))
    assert b.log.events == []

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
@@ solution
"""Warehouse robot task manager.

Robots move on a grid (one cell per tick, horizontal or vertical moves only),
pick up tasks, deliver them, and recharge at a charger.
Higher task priority = more urgent.
"""
from __future__ import annotations

import heapq
import itertools
import math
from dataclasses import dataclass, field
from enum import Enum

# --------------------------------------------------------------------- models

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

# ----------------------------------------------------------------------- grid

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

    def distance(self, a, b):
        return abs(a[0] - b[0]) + abs(a[1] - b[1])   # fix: Manhattan, matches real moves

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

# ---------------------------------------------------------------------- queue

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

# --------------------------------------------------------------------- policy

class BatteryPolicy:
    COST_PER_CELL = 1.0     # percent per cell moved
    RESERVE = 15.0          # percent that must remain after a trip
    CHARGE_RATE = 10.0      # percent per tick at the charger

    def trip_cost(self, grid, robot, task):
        return (grid.distance(robot.position, task.pickup)
                + grid.distance(task.pickup, task.dropoff)) * self.COST_PER_CELL

    def can_accept(self, grid, robot, task):
        return robot.battery - self.trip_cost(grid, robot, task) >= self.RESERVE

    def needs_charge(self, robot):
        return robot.battery < self.RESERVE

# ------------------------------------------------------------------------ log

class EventLog:
    def __init__(self):
        self.events = []   # fix: instance attribute, not shared across logs

    def record(self, tick, kind, **data):
        self.events.append({"tick": tick, "kind": kind, **data})

    def of_kind(self, kind):
        return [e for e in self.events if e["kind"] == kind]   # fix: == not is

# -------------------------------------------------------------------- manager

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
        return [r for r in self.robots.values() if r.state == RobotState.IDLE]

    def dispatch(self):
        for robot in self.idle_robots():
            if self.policy.needs_charge(robot):                      # fix: needs_charge is used
                robot.state = RobotState.CHARGING
                continue
            task = self.queue.pop()
            if task is None:
                return
            if not self.policy.can_accept(self.grid, robot, task):
                self.queue.push(task)                                # fix: don't lose the task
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
            robot.battery = min(100.0, robot.battery + self.policy.CHARGE_RATE)   # fix: cap at 100
            if robot.battery >= 100:
                robot.state = RobotState.IDLE
            return

        if robot.state != RobotState.MOVING:
            return

        task = robot.task
        if task.status == TaskStatus.CANCELLED:                      # fix: stop on cancel
            robot.task = None
            robot.state = RobotState.IDLE
            return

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
                robot.state = RobotState.IDLE                        # fix: the crash
                self.log.record(self.tick, "delivered", task=task.id, robot=robot.id)
            return

        robot.history.append(robot.position)
        before = robot.position
        robot.position = self.grid.step_towards(robot.position, target)
        if robot.position != before:                                 # fix: only spend battery on real moves
            robot.battery -= self.policy.COST_PER_CELL
        if robot.battery <= 0:
            robot.state = RobotState.ERROR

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
- What's `robot.state` right after a delivery — does anything set it back?
- Two tasks with the same priority go into the heap. What does Python compare when priorities tie?
- What happens when `self.robots` is empty?
- What does `cancel()` do if the id isn't in `self.tasks`?
- `heapq` is a min-heap — does that match "higher priority = more urgent"?
- If a robot can't afford the popped task, where does that task go?
- Robots only move one axis at a time — does `distance()` measure that, or a straight line?
- Does anything watch for a cancelled task while a robot is mid-delivery?
- Can `in_bounds` return `True` for a cell one past the edge?
- Is there anything stopping `battery` from going above 100?
- Call `stats()` twice in a row — does `completed` look right both times?
- If you create a second `EventLog()`, does it start empty?
- Submit two tasks with the same id — what happens to the first one?
@@ notes
**Issues in priority order:** (1) crash: after a delivery the robot stays `MOVING` with `task = None`, so the next tick raises `AttributeError`; the robot is never set back to `IDLE`; (2) crash: equal priorities compare `Task` objects as a heap tie-breaker, raising `TypeError` (add a counter); (3) crash: `stats()` with no robots divides by zero; (4) crash: `cancel()` with an unknown id raises a confusing `KeyError`; (5) wrong result: `heapq` is a min-heap, so the *lowest* priority is served first; (6) wrong result: a task a robot can't afford is popped and never put back, so it's lost forever; (7) wrong result: battery cost used Euclidean distance, but robots only move horizontally/vertically (Manhattan); (8) wrong result: cancelling an assigned task didn't stop the robot; (9) wrong result: `in_bounds` allowed `x == width`, outside the grid; (10) wrong result: charging wasn't capped at 100%; (11) wrong result: `stats()`'s mutable default list grew across calls, and "waiting" counted cancelled tasks; (12) latent: `EventLog.events` was a class attribute shared by every log; (13) latent: `of_kind` compared strings with `is`; (14) latent: `submit()` silently overwrote a duplicate task id; (15) latent: `needs_charge()` was never called, so low-battery idle robots were never sent to charge.

**Design (mention, don't necessarily fix):** dispatch always picks the first idle robot, not the closest one; `trip_cost` ignores the trip back to the charger; a robot stuck behind an obstacle still loses battery every tick without moving. **Good parts to mention:** enums for state, dataclasses, the battery policy is injected (easy to test).
```
## Your final summary template

Use this in the last 5 minutes of every mock and every real interview:

> "The code is a **[what it does]**. I found **[N] issues**. The critical ones were **[crashes]**, then **[wrong results]**. I fixed them in that order and added tests for **[cases]**. I also noticed **[design/readability issues]**. With more time I'd **[extension / performance / types / enum]**."

## After the mocks

- Re-do any day whose exercises felt slow, especially **Day 1** (data structures) and **Day 5** (bugs).
- Re-build the Day 4 system from scratch once more, in under 40 minutes.
- Re-read the Day 6 quick-fire answers out loud the morning of the interview.
