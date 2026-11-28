# Mock interview day

Today is the real thing: two full 60-minute sessions, one per sitting, under interview conditions. Each mock gives you an unfamiliar codebase. You read it, explain it, find and fix the bugs in priority order, test, and summarise. Press **Check** to run the hidden test suite, but only once you think you're done, the way you'd hand in work to an interviewer.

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

## Mock 1 · Robot task scheduler

```exercise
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
@@ notes
**Issues in priority order:** (1) crash: `pending()` returns `None` because `list.sort()` returns `None`; (2) crash: `complete()` on an idle robot raises `AttributeError` instead of a clear `ValueError`; (3) wrong result: the robot is never freed (`current_task` isn't reset); (4) wrong result: `> 10` contradicts "at least 10%"; (5) latent: mutable default `tasks=[]`; (6) design: `current_task: Task = None` should be `Optional[Task]`, magic numbers should be named constants, and status strings should be an `Enum`.

**Extension:** accept `choose=lambda candidates, task: ...` in `__init__` (default: lowest trip cost) and call it in `assign_all` (Strategy pattern).
```

### Likely follow-up questions

<details><summary>What happens with 10,000 tasks and 500 robots? How would you speed it up?</summary>

`assign_all` is O(T × R). Keep a heap of pending tasks instead of re-sorting, keep a set of idle robots, and use a spatial index (grid buckets) to find nearby robots without scanning all of them.
</details>

<details><summary>Why is <code>status</code> as a string a problem?</summary>

Typos (`"asigned"`) fail silently, and the set of valid values isn't documented. An `Enum` makes invalid states impossible and lets you define allowed transitions.
</details>

<details><summary>How would you make sure two robots never get the same task?</summary>

Assignment happens in one place, and the task's status changes in the same step. With concurrency, add a lock around `assign_all` or use an atomic compare-and-set in the database (`UPDATE ... WHERE status = 'pending'`).
</details>

## Mock 2 · Inventory and order picking

```exercise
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
@@ starter
from dataclasses import dataclass


@dataclass
class Order:
    id: str
    items: dict            # sku -> quantity
    status: str = "open"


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


@dataclass
class Order:
    id: str
    items: dict            # sku -> quantity
    status: str = "open"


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
@@ notes
**Issues in priority order:** (1) crash: `available` raises `KeyError` for unknown SKUs; (2) wrong result: `can_fulfil` returns `True` after the first line and uses `>` instead of `>=`; (3) wrong result: `reserve` overwrites reservations instead of adding; (4) wrong result: `pick` never releases the reservation, so stock is double-counted; (5) state: `pick`/`cancel`/`reserve` don't check the order's status, so cancelling an unreserved order makes reservations negative; (6) wrong result: `low_stock` ignores reservations and isn't sorted; (7) latent: mutable default `stock={}`.
```

### Likely follow-up questions

<details><summary>Two pickers reserve the last item at the same moment. What goes wrong and how do you fix it?</summary>

Both see `available >= qty` before either writes: a race condition. Make check-and-reserve atomic with a lock, or a single conditional database update (`UPDATE stock SET reserved = reserved + q WHERE qty - reserved >= q`).
</details>

<details><summary>How would you keep an audit trail?</summary>

Record every change as an event (`reserved`, `picked`, `cancelled`) in an append-only log. You can rebuild state from it and debug disputes. The Observer pattern fits: the inventory publishes events and a logger subscribes.
</details>

<details><summary>Why might <code>reserve</code> leave things half-done, and how do you prevent it?</summary>

If an exception happens partway through the loop, some SKUs are reserved and others aren't. Validate everything first (as `can_fulfil` does), then apply. Or build the new state in a copy and swap it in at the end.
</details>

## Your final summary template

Use this in the last 5 minutes of every mock and every real interview:

> "The code is a **[what it does]**. I found **[N] issues**. The critical ones were **[crashes]**, then **[wrong results]**. I fixed them in that order and added tests for **[cases]**. I also noticed **[design/readability issues]**. With more time I'd **[extension / performance / types / enum]**."

## After the mocks

- Re-do any day whose exercises felt slow, especially **Day 1** (data structures) and **Day 5** (bugs).
- Re-build the Day 4 system from scratch once more, in under 40 minutes.
- Re-read the Day 6 quick-fire answers out loud the morning of the interview.
