# Mock interview day

Today is the real thing: a run of timed sessions, one per sitting, under interview conditions, building from quick 20-minute warm-ups to full 60-minute mocks. Each gives you an unfamiliar codebase. You read it, explain it, find and fix the bugs in priority order, test, and summarise. Press **Check** to run the hidden test suite, but only once you think you're done, the way you'd hand in work to an interviewer.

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

## Quick mocks (20 min each)

Short on time, or want more reps? These three are smaller, single-file versions of the same process, each sampling a different mix of topics from the week.

```drill
@@ title Quick mocks
title: Mock 1 · Score leaderboard
kind: mock
time: 20 min
timer: 20
file: leaderboard.py
@@ prompt
**Context:** a quiz app tracks player scores across rounds.

**Expected behaviour**

- `add(name, points)` adds `points` to a player's running total (starts at `0` for a new player).
- `top(n=3)` returns the `n` highest-scoring names, highest first (ties: whichever was added first).
- `rank(name)` returns the player's 1-based position (`1` = highest score).

**Your tasks**

1. Find, prioritise and fix the issues.
2. Write your own tests for: a brand-new player, a tie, and a player ranked last.
@@ starter
class Leaderboard:
    def __init__(self):
        self.scores = {}

    def add(self, name, points):
        self.scores[name] += points

    def top(self, n=3):
        names = sorted(self.scores, key=lambda name: self.scores[name])
        return names[:n]

    def rank(self, name):
        names = sorted(self.scores, key=lambda n: self.scores[n], reverse=True)
        return names.index(name)

board = Leaderboard()
board.add("Ada", 10)
board.add("Lin", 25)
print(board.top(1))
@@ tests
def board_with_scores():
    board = Leaderboard()
    for name, points in [("Ada", 10), ("Lin", 25), ("Sam", 25)]:
        board.add(name, points)
    return board

def test_new_player_starts_at_zero():
    board = Leaderboard()
    board.add("Ada", 5)
    assert board.scores["Ada"] == 5

def test_points_accumulate():
    board = Leaderboard()
    board.add("Ada", 5)
    board.add("Ada", 7)
    assert board.scores["Ada"] == 12

def test_top_is_highest_first():
    board = board_with_scores()
    assert board.top(1) == ["Lin"]

def test_top_breaks_ties_by_insertion_order():
    board = board_with_scores()
    assert board.top(2) == ["Lin", "Sam"]

def test_rank_is_one_based():
    board = board_with_scores()
    assert board.rank("Lin") == 1
    assert board.rank("Ada") == 3
@@ solution
class Leaderboard:
    def __init__(self):
        self.scores = {}

    def add(self, name, points):
        self.scores[name] = self.scores.get(name, 0) + points   # no KeyError for new players

    def top(self, n=3):
        names = sorted(self.scores, key=lambda name: self.scores[name], reverse=True)   # highest first
        return names[:n]

    def rank(self, name):
        names = sorted(self.scores, key=lambda n: self.scores[n], reverse=True)
        return names.index(name) + 1   # 1-based, not 0-based

board = Leaderboard()
board.add("Ada", 10)
board.add("Lin", 25)
print(board.top(1))
@@ notes
**Issues in priority order:** (1) crash: `add` raises `KeyError` for any name not already in `scores`; (2) wrong result: `top` sorts ascending, so it returns the lowest scorers first; (3) wrong result: `rank` returns a 0-based index instead of a 1-based rank.
@@@
title: Mock 2 · Robot fleet check-in
kind: mock
time: 20 min
timer: 20
file: fleet.py
@@ prompt
**Context:** a small fleet of robots checks in with their position.

**Expected behaviour**

- Each `Fleet()` tracks its own robots; two fleets never share data.
- `add(robot_id, position)` registers a robot.
- `closest_to(point)` returns the id of the robot nearest to `point` (straight-line distance), or `None` if the fleet is empty.
- `is_same_spot(id_a, id_b)` is `True` only when both robots are at equal coordinates (not necessarily the same tuple object).

**Your tasks**

1. Find, prioritise and fix the issues.
2. Write your own tests for: an empty fleet, two robots at equal-but-distinct position tuples, and two fleets used side by side.
@@ starter
import math

class Fleet:
    robots = {}

    def add(self, robot_id, position):
        self.robots[robot_id] = position

    def closest_to(self, point):
        best_id = None
        best_d = 0
        for robot_id, pos in self.robots.items():
            d = math.dist(pos, point)
            if d < best_d:
                best_id, best_d = robot_id, d
        return best_id

    def is_same_spot(self, id_a, id_b):
        return self.robots[id_a] is self.robots[id_b]

fleet = Fleet()
fleet.add("R1", (0, 0))
fleet.add("R2", (3, 4))
print(fleet.closest_to((1, 1)))
@@ tests
def test_fleets_do_not_share_robots():
    a = Fleet()
    a.add("R1", (0, 0))
    assert Fleet().robots == {}

def test_empty_fleet_has_no_closest_robot():
    assert Fleet().closest_to((0, 0)) is None

def test_closest_to_picks_nearest():
    fleet = Fleet()
    fleet.add("R1", (0, 0))
    fleet.add("R2", (3, 4))
    assert fleet.closest_to((1, 1)) == "R1"
    assert fleet.closest_to((4, 4)) == "R2"

def test_is_same_spot_compares_values_not_identity():
    fleet = Fleet()
    fleet.add("R1", (1, 1))
    fleet.add("R2", (1, 1))
    assert fleet.is_same_spot("R1", "R2") is True

def test_is_same_spot_detects_different_positions():
    fleet = Fleet()
    fleet.add("R1", (0, 0))
    fleet.add("R2", (1, 1))
    assert fleet.is_same_spot("R1", "R2") is False
@@ solution
import math

class Fleet:
    def __init__(self):
        self.robots = {}                          # own dict per fleet, not shared

    def add(self, robot_id, position):
        self.robots[robot_id] = position

    def closest_to(self, point):
        best_id = None
        best_d = math.inf                          # no real distance is above infinity
        for robot_id, pos in self.robots.items():
            d = math.dist(pos, point)
            if d < best_d:
                best_id, best_d = robot_id, d
        return best_id

    def is_same_spot(self, id_a, id_b):
        return self.robots[id_a] == self.robots[id_b]   # compare values, not identity

fleet = Fleet()
fleet.add("R1", (0, 0))
fleet.add("R2", (3, 4))
print(fleet.closest_to((1, 1)))
@@ notes
**Issues in priority order:** (1) wrong result: `robots = {}` is a class attribute, so every `Fleet()` shares the same dict; (2) wrong result: `best_d = 0` means nothing is ever closer, so `closest_to` always returns `None`; (3) wrong result: `is` checks identity, so two equal-but-different position tuples compare unequal.
@@@
title: Mock 3 · Shopping cart discounts
kind: mock
time: 20 min
timer: 20
file: cart.py
@@ prompt
**Context:** a shopping cart applies a pluggable discount rule and checks free-shipping eligibility.

**Expected behaviour**

- `add_item(name, price)` adds an item.
- `average_item_price()` returns the mean item price, or `0` for an empty cart.
- `apply_discount(rule)` calls `rule(total)` and returns its result; if `rule` itself is broken, that error should **not** be hidden.
- `qualifies_for_free_shipping(threshold)`: `True` when the cart total is at least `threshold`. A `threshold` of `0` means "always free"; a missing (`None`) threshold means "never free".

**Your tasks**

1. Find, prioritise and fix the issues.
2. Write your own tests for: an empty cart, a broken discount rule, and a `0` free-shipping threshold.
@@ starter
class Cart:
    def __init__(self, items=None):
        self.items = items if items is not None else []

    def add_item(self, name, price):
        self.items.append((name, price))

    def total(self):
        return sum(price for _, price in self.items)

    def average_item_price(self):
        return self.total() / len(self.items)

    def apply_discount(self, rule):
        try:
            return rule(self.total())
        except:
            return self.total()

    def qualifies_for_free_shipping(self, threshold):
        if not threshold:
            return False
        return self.total() >= threshold

cart = Cart()
cart.add_item("mug", 8)
cart.add_item("pen", 2)
print(cart.apply_discount(lambda t: t * 0.9))
@@ tests
def test_average_item_price():
    cart = Cart()
    cart.add_item("mug", 8)
    cart.add_item("pen", 2)
    assert cart.average_item_price() == 5

def test_average_of_empty_cart_is_zero():
    assert Cart().average_item_price() == 0

def test_apply_discount_uses_the_rule():
    cart = Cart()
    cart.add_item("mug", 10)
    assert cart.apply_discount(lambda t: t * 0.5) == 5

def test_apply_discount_does_not_hide_broken_rules():
    cart = Cart()
    cart.add_item("mug", 10)
    with raises(TypeError):
        cart.apply_discount(lambda t: t / "free")

def test_zero_threshold_is_always_free():
    cart = Cart()
    cart.add_item("mug", 1)
    assert cart.qualifies_for_free_shipping(0) is True

def test_none_threshold_is_never_free():
    cart = Cart()
    cart.add_item("mug", 100)
    assert cart.qualifies_for_free_shipping(None) is False

def test_meets_threshold():
    cart = Cart()
    cart.add_item("mug", 20)
    assert cart.qualifies_for_free_shipping(15) is True
@@ solution
class Cart:
    def __init__(self, items=None):
        self.items = items if items is not None else []

    def add_item(self, name, price):
        self.items.append((name, price))

    def total(self):
        return sum(price for _, price in self.items)

    def average_item_price(self):
        if not self.items:
            return 0
        return self.total() / len(self.items)

    def apply_discount(self, rule):
        return rule(self.total())                      # let a broken rule raise, don't hide it

    def qualifies_for_free_shipping(self, threshold):
        if threshold is None:                            # 0 means "always free", not "not set"
            return False
        return self.total() >= threshold

cart = Cart()
cart.add_item("mug", 8)
cart.add_item("pen", 2)
print(cart.apply_discount(lambda t: t * 0.9))
@@ notes
**Issues in priority order:** (1) crash: `average_item_price` divides by zero on an empty cart; (2) latent: the bare `except` in `apply_discount` would hide a broken discount rule instead of surfacing it; (3) wrong result: `if not threshold` treats a `0` threshold ("always free") the same as a missing one.

**Extension:** make `apply_discount` accept a list of rules and apply them in order (chain of responsibility).
```
## Standard mocks (60 min)

Two full 60-minute sessions, one per sitting, under interview conditions.

```drill
@@ title Standard mocks
title: Mock 4 · Robot task scheduler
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
@@@
title: Mock 5 · Inventory and order picking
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
```
## Large mocks (60 min, harder)

Three bigger, closer-to-real codebases (~200-250 lines across several classes). Same rules, same 60-minute timer. You won't fix everything in time, and that's expected: the goal is to find the most important problems, fix those well, and explain the rest.

```drill
@@ title Large mocks
title: Mock 6 · Warehouse robot task manager
kind: mock
time: 60 min
timer: 60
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
@@ notes
**Issues in priority order:** (1) crash: after a delivery the robot stays `MOVING` with `task = None`, so the next tick raises `AttributeError`; the robot is never set back to `IDLE`; (2) crash: equal priorities compare `Task` objects as a heap tie-breaker, raising `TypeError` (add a counter); (3) crash: `stats()` with no robots divides by zero; (4) crash: `cancel()` with an unknown id raises a confusing `KeyError`; (5) wrong result: `heapq` is a min-heap, so the *lowest* priority is served first; (6) wrong result: a task a robot can't afford is popped and never put back, so it's lost forever; (7) wrong result: battery cost used Euclidean distance, but robots only move horizontally/vertically (Manhattan); (8) wrong result: cancelling an assigned task didn't stop the robot; (9) wrong result: `in_bounds` allowed `x == width`, outside the grid; (10) wrong result: charging wasn't capped at 100%; (11) wrong result: `stats()`'s mutable default list grew across calls, and "waiting" counted cancelled tasks; (12) latent: `EventLog.events` was a class attribute shared by every log; (13) latent: `of_kind` compared strings with `is`; (14) latent: `submit()` silently overwrote a duplicate task id; (15) latent: `needs_charge()` was never called, so low-battery idle robots were never sent to charge.

**Design (mention, don't necessarily fix):** dispatch always picks the first idle robot, not the closest one; `trip_cost` ignores the trip back to the charger; a robot stuck behind an obstacle still loses battery every tick without moving. **Good parts to mention:** enums for state, dataclasses, the battery policy is injected (easy to test).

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

Make the "which idle robot gets this task" choice pluggable, same as the Strategy pattern from Mock 4: inject a `choose(candidates, task)` callable instead of hardcoding "first idle robot".
</details>

<details><summary>What's good about this design?</summary>

Enums make invalid states hard to represent, dataclasses keep the models terse, and the battery policy is injected rather than hardcoded, so it's easy to swap or test in isolation.
</details>
@@@
title: Mock 7 · Fleet telemetry & alerting
kind: mock
time: 60 min
timer: 60
file: telemetry.py
@@ prompt
**Context:** robots send sensor readings (battery %, motor temperature, speed). Rules check recent readings and raise alerts; notifiers are told about new alerts. All timestamps are in seconds.

**Expected behaviour**

- A `SlidingWindow` keeps only the most recent `size` readings for one sensor.
- Rules only fire once a sensor has reported, use the **whole** window where relevant, and handle too little data without crashing.
- The same alert must not fire twice while its condition is still active, and it must resolve once the condition clears.
- A broken notifier must not crash the hub, but must not be silently swallowed either.

**Your tasks**

1. Run it. Fix the crashes one at a time until the demo runs.
2. Then find the logic bugs: the demo has a battery dropping fast and a robot silent for ~95 seconds. Which alerts should fire?
3. Tests: window size, battery drop, stale data, the same alert not sent twice, an alert resolving.
@@ starter
"""Fleet telemetry and alerting.

Robots send sensor readings: battery (%), motor_temp (deg C), speed (m/s).
Rules check recent readings and raise alerts. Notifiers are told about new
alerts. The same alert must not be sent twice while it is still active, and
it should be resolved once the condition clears.
All timestamps are in seconds.
"""
from __future__ import annotations

from abc import ABC, abstractmethod
from collections import deque
from dataclasses import dataclass

# --------------------------------------------------------------------- models

@dataclass
class Reading:
    robot_id: str
    sensor: str
    value: float
    timestamp: float

@dataclass
class Alert:
    robot_id: str
    rule: str
    message: str
    timestamp: float
    severity: str = "warning"

# --------------------------------------------------------------------- window

class SlidingWindow:
    """Keeps the most recent `size` readings for one sensor."""

    def __init__(self, size):
        self.size = size
        self.values = deque()

    def add(self, reading):
        self.values.append(reading)

    def mean(self):
        return sum(r.value for r in self.values) / len(self.values)

    def latest(self):
        return self.values[-1]

    def oldest(self):
        return self.values[0]

# ---------------------------------------------------------------------- rules

class Rule(ABC):
    name = "rule"

    @abstractmethod
    def check(self, robot_id, windows, now):
        """Return an Alert, or None if everything is fine."""

class ThresholdRule(Rule):
    def __init__(self, sensor, max_value, severity="warning"):
        self.sensor = sensor
        self.max_value = max_value
        self.severity = severity
        self.name = f"{sensor}_above_{max_value}"

    def check(self, robot_id, windows, now):
        window = windows[self.sensor]
        if window.mean() > self.max_value:
            return Alert(robot_id, self.name,
                         f"{self.sensor} mean {window.mean():.1f} > {self.max_value}",
                         now, self.severity)

class LowBatteryRule(Rule):
    name = "low_battery"

    def __init__(self, min_percent=20):
        self.min_percent = min_percent

    def check(self, robot_id, windows, now):
        battery = windows["battery"].latest().value
        if battery < self.min_percent:
            return Alert(robot_id, self.name, f"battery at {battery}%", now, "critical")

class RateOfChangeRule(Rule):
    """Alert if a sensor changes faster than max_rate units per second."""

    def __init__(self, sensor, max_rate):
        self.sensor = sensor
        self.max_rate = max_rate
        self.name = f"{sensor}_rate"

    def check(self, robot_id, windows, now):
        window = windows[self.sensor]
        first, last = window.oldest(), window.latest()
        rate = (last.value - first.value) / (last.timestamp - first.timestamp)
        if rate > self.max_rate:
            return Alert(robot_id, self.name, f"{self.sensor} changing {rate:.2f}/s", now)

class StaleDataRule(Rule):
    name = "stale_data"

    def __init__(self, max_age):
        self.max_age = max_age   # seconds

    def check(self, robot_id, windows, now):
        newest = max(w.latest().timestamp for w in windows.values())
        if now - newest > self.max_age * 1000:
            return Alert(robot_id, self.name, f"no data for {now - newest:.0f}s", now, "critical")

# ------------------------------------------------------------------ notifiers

class Notifier(ABC):
    @abstractmethod
    def notify(self, alert): ...

class ConsoleNotifier(Notifier):
    def notify(self, alert):
        print(f"[{alert.severity.upper()}] {alert.robot_id}: {alert.message}")

class EscalationNotifier(Notifier):
    """Escalates a robot after its 3rd critical alert."""

    def __init__(self):
        self.critical_counts = {}
        self.escalated = []

    def notify(self, alert):
        if alert.severity == "critical":
            self.critical_counts[alert.robot_id] += 1
            if self.critical_counts[alert.robot_id] == 3:
                self.escalated.append(alert.robot_id)

# -------------------------------------------------------------- alert manager

class AlertManager:
    def __init__(self, notifiers=[]):
        self.notifiers = notifiers
        self.active = {}          # (robot_id, rule) -> Alert
        self.history = []

    def subscribe(self, notifier):
        self.notifiers.append(notifier)

    def raise_alert(self, alert):
        key = [alert.robot_id, alert.rule]
        if key in self.active:
            return
        self.active[key] = alert
        self.history.append(alert)
        for n in self.notifiers:
            try:
                n.notify(alert)
            except Exception:
                pass

    def resolve(self, robot_id, rule):
        del self.active[(robot_id, rule)]

# ------------------------------------------------------------------------ hub

class TelemetryHub:
    def __init__(self, rules, alert_manager, window_size=5):
        self.rules = rules
        self.alerts = alert_manager
        self.window_size = window_size
        self.windows = {}         # robot_id -> {sensor: SlidingWindow}

    def ingest(self, reading):
        robot_windows = self.windows.setdefault(reading.robot_id, {})
        window = robot_windows.setdefault(reading.sensor, SlidingWindow(self.window_size))
        window.add(reading)
        self.evaluate(reading.robot_id, reading.timestamp)

    def evaluate(self, robot_id, now):
        windows = self.windows[robot_id]
        for rule in self.rules:
            alert = rule.check(robot_id, windows, now)
            if alert:
                self.alerts.raise_alert(alert)

    def check_all(self, now):
        for robot_id in self.windows:
            self.evaluate(robot_id, now)

    def fleet_summary(self):
        summary = {}
        for robot_id, windows in self.windows.items():
            summary[robot_id] = {s: round(w.mean(), 1) for s, w in windows.items()}
        return summary

if __name__ == "__main__":
    manager = AlertManager()
    manager.subscribe(ConsoleNotifier())
    manager.subscribe(EscalationNotifier())

    hub = TelemetryHub(
        rules=[
            ThresholdRule("motor_temp", 80),
            LowBatteryRule(20),
            RateOfChangeRule("battery", 2.0),
            StaleDataRule(30),
        ],
        alert_manager=manager,
    )

    hub.ingest(Reading("r1", "battery", 90, 0))
    hub.ingest(Reading("r1", "motor_temp", 60, 1))
    hub.ingest(Reading("r1", "battery", 70, 5))
    hub.ingest(Reading("r1", "motor_temp", 95, 6))
    hub.check_all(now=100)

    print(hub.fleet_summary())
@@ tests
def test_rule_skips_sensor_that_has_not_reported_yet():
    manager = AlertManager()
    hub = TelemetryHub(rules=[ThresholdRule("motor_temp", 80)], alert_manager=manager)
    hub.ingest(Reading("r1", "battery", 90, 0))   # no motor_temp reading yet
    assert manager.history == []

def test_window_keeps_only_the_most_recent_readings():
    window = SlidingWindow(2)
    window.add(Reading("r1", "battery", 10, 0))
    window.add(Reading("r1", "battery", 20, 1))
    window.add(Reading("r1", "battery", 30, 2))
    assert [r.value for r in window.values] == [20, 30]

def test_battery_drop_triggers_rate_of_change_alert():
    manager = AlertManager()
    hub = TelemetryHub(rules=[RateOfChangeRule("battery", 2.0)], alert_manager=manager)
    hub.ingest(Reading("r1", "battery", 90, 0))
    hub.ingest(Reading("r1", "battery", 70, 5))   # dropping 4%/s
    assert len(manager.history) == 1
    assert manager.history[0].rule == "battery_rate"

def test_stale_data_fires_after_max_age_seconds():
    manager = AlertManager()
    hub = TelemetryHub(rules=[StaleDataRule(max_age=30)], alert_manager=manager)
    hub.ingest(Reading("r1", "battery", 90, 0))
    hub.evaluate("r1", now=100)
    assert manager.history[-1].severity == "critical"

def test_same_alert_is_not_sent_twice_while_active():
    manager = AlertManager()
    hub = TelemetryHub(rules=[LowBatteryRule(20)], alert_manager=manager)
    hub.ingest(Reading("r1", "battery", 10, 0))
    hub.ingest(Reading("r1", "battery", 9, 1))
    assert len(manager.history) == 1

def test_alert_resolves_once_the_condition_clears():
    manager = AlertManager()
    hub = TelemetryHub(rules=[LowBatteryRule(20)], alert_manager=manager)
    hub.ingest(Reading("r1", "battery", 10, 0))
    assert ("r1", "low_battery") in manager.active
    hub.ingest(Reading("r1", "battery", 50, 1))
    assert ("r1", "low_battery") not in manager.active

def test_escalation_after_third_critical_alert():
    escalation = EscalationNotifier()
    manager = AlertManager([escalation])
    hub = TelemetryHub(rules=[LowBatteryRule(20)], alert_manager=manager)
    hub.ingest(Reading("r1", "battery", 10, 0))
    hub.ingest(Reading("r1", "battery", 50, 1))     # resolves
    hub.ingest(Reading("r1", "battery", 10, 2))     # fires again
    hub.ingest(Reading("r1", "battery", 50, 3))     # resolves
    hub.ingest(Reading("r1", "battery", 10, 4))     # fires a 3rd time
    assert escalation.escalated == ["r1"]

def test_alert_managers_do_not_share_notifiers():
    a = AlertManager()
    a.subscribe(ConsoleNotifier())
    assert AlertManager().notifiers == []

def test_resolving_an_inactive_alert_does_not_raise():
    manager = AlertManager()
    manager.resolve("r1", "low_battery")

def test_rate_rule_ignores_a_single_reading():
    manager = AlertManager()
    hub = TelemetryHub(rules=[RateOfChangeRule("battery", 2.0)], alert_manager=manager)
    hub.ingest(Reading("r1", "battery", 90, 0))
    assert manager.history == []

def test_fleet_summary_skips_sensors_with_no_readings():
    manager = AlertManager()
    hub = TelemetryHub(rules=[], alert_manager=manager)
    hub.ingest(Reading("r1", "battery", 90, 0))
    assert hub.fleet_summary() == {"r1": {"battery": 90.0}}
@@ solution
"""Fleet telemetry and alerting.

Robots send sensor readings: battery (%), motor_temp (deg C), speed (m/s).
Rules check recent readings and raise alerts. Notifiers are told about new
alerts. The same alert must not be sent twice while it is still active, and
it should be resolved once the condition clears.
All timestamps are in seconds.
"""
from __future__ import annotations

from abc import ABC, abstractmethod
from collections import deque
from dataclasses import dataclass

# --------------------------------------------------------------------- models

@dataclass
class Reading:
    robot_id: str
    sensor: str
    value: float
    timestamp: float

@dataclass
class Alert:
    robot_id: str
    rule: str
    message: str
    timestamp: float
    severity: str = "warning"

# --------------------------------------------------------------------- window

class SlidingWindow:
    """Keeps the most recent `size` readings for one sensor."""

    def __init__(self, size):
        if size <= 0:                              # fix: a non-positive size made no sense
            raise ValueError("size must be positive")
        self.size = size
        self.values = deque(maxlen=size)            # fix: actually bounded, no memory leak

    def add(self, reading):
        self.values.append(reading)

    def mean(self):
        return sum(r.value for r in self.values) / len(self.values)

    def latest(self):
        return self.values[-1]

    def oldest(self):
        return self.values[0]

# ---------------------------------------------------------------------- rules

class Rule(ABC):
    name = "rule"

    @abstractmethod
    def check(self, robot_id, windows, now):
        """Return an Alert, or None if everything is fine."""

class ThresholdRule(Rule):
    def __init__(self, sensor, max_value, severity="warning"):
        self.sensor = sensor
        self.max_value = max_value
        self.severity = severity
        self.name = f"{sensor}_above_{max_value}"

    def check(self, robot_id, windows, now):
        window = windows.get(self.sensor)
        if window is None or not window.values:      # fix: sensor hasn't reported yet
            return None
        if window.mean() > self.max_value:
            return Alert(robot_id, self.name,
                         f"{self.sensor} mean {window.mean():.1f} > {self.max_value}",
                         now, self.severity)
        return None

class LowBatteryRule(Rule):
    name = "low_battery"

    def __init__(self, min_percent=20):
        self.min_percent = min_percent

    def check(self, robot_id, windows, now):
        window = windows.get("battery")
        if window is None or not window.values:       # fix: sensor hasn't reported yet
            return None
        battery = window.latest().value
        if battery < self.min_percent:
            return Alert(robot_id, self.name, f"battery at {battery}%", now, "critical")
        return None

class RateOfChangeRule(Rule):
    """Alert if a sensor changes faster than max_rate units per second."""

    def __init__(self, sensor, max_rate):
        self.sensor = sensor
        self.max_rate = max_rate
        self.name = f"{sensor}_rate"

    def check(self, robot_id, windows, now):
        window = windows.get(self.sensor)
        if window is None or len(window.values) < 2:   # fix: need 2+ readings
            return None
        first, last = window.oldest(), window.latest()
        dt = last.timestamp - first.timestamp
        if dt <= 0:                                     # fix: no div-by-zero on equal timestamps
            return None
        rate = abs(last.value - first.value) / dt       # fix: abs, so drops alert too
        if rate > self.max_rate:
            return Alert(robot_id, self.name, f"{self.sensor} changing {rate:.2f}/s", now)
        return None

class StaleDataRule(Rule):
    name = "stale_data"

    def __init__(self, max_age):
        self.max_age = max_age   # seconds

    def check(self, robot_id, windows, now):
        if not windows:
            return None
        newest = max(w.latest().timestamp for w in windows.values() if w.values)
        if now - newest > self.max_age:                  # fix: both sides in seconds
            return Alert(robot_id, self.name, f"no data for {now - newest:.0f}s", now, "critical")
        return None

# ------------------------------------------------------------------ notifiers

class Notifier(ABC):
    @abstractmethod
    def notify(self, alert): ...

class ConsoleNotifier(Notifier):
    def notify(self, alert):
        print(f"[{alert.severity.upper()}] {alert.robot_id}: {alert.message}")

class EscalationNotifier(Notifier):
    """Escalates a robot after its 3rd critical alert."""

    def __init__(self):
        self.critical_counts = {}
        self.escalated = []

    def notify(self, alert):
        if alert.severity == "critical":
            self.critical_counts[alert.robot_id] = self.critical_counts.get(alert.robot_id, 0) + 1   # fix
            if self.critical_counts[alert.robot_id] == 3:
                self.escalated.append(alert.robot_id)

# -------------------------------------------------------------- alert manager

class AlertManager:
    def __init__(self, notifiers=None):
        self.notifiers = list(notifiers) if notifiers else []   # fix: no shared mutable default
        self.active = {}          # (robot_id, rule) -> Alert
        self.history = []

    def subscribe(self, notifier):
        self.notifiers.append(notifier)

    def raise_alert(self, alert):
        key = (alert.robot_id, alert.rule)    # fix: tuple, hashable
        if key in self.active:
            return
        self.active[key] = alert
        self.history.append(alert)
        for n in self.notifiers:
            try:
                n.notify(alert)
            except Exception:
                import logging
                logging.exception("Notifier %r failed", n)   # fix: don't hide the error

    def resolve(self, robot_id, rule):
        self.active.pop((robot_id, rule), None)   # fix: no KeyError for an inactive alert

# ------------------------------------------------------------------------ hub

class TelemetryHub:
    def __init__(self, rules, alert_manager, window_size=5):
        self.rules = rules
        self.alerts = alert_manager
        self.window_size = window_size
        self.windows = {}         # robot_id -> {sensor: SlidingWindow}

    def ingest(self, reading):
        robot_windows = self.windows.setdefault(reading.robot_id, {})
        if reading.sensor not in robot_windows:                       # fix: don't replace an existing window
            robot_windows[reading.sensor] = SlidingWindow(self.window_size)
        window = robot_windows[reading.sensor]
        if window.values and reading.timestamp < window.latest().timestamp:
            return                                                     # fix: ignore out-of-order readings
        window.add(reading)
        self.evaluate(reading.robot_id, reading.timestamp)

    def evaluate(self, robot_id, now):
        windows = self.windows[robot_id]
        for rule in self.rules:
            alert = rule.check(robot_id, windows, now)
            if alert:
                self.alerts.raise_alert(alert)
            else:
                self.alerts.resolve(robot_id, rule.name)    # fix: clear the alert once it's gone

    def check_all(self, now):
        for robot_id in self.windows:
            self.evaluate(robot_id, now)

    def fleet_summary(self):
        summary = {}
        for robot_id, windows in self.windows.items():
            summary[robot_id] = {s: round(w.mean(), 1) for s, w in windows.items() if w.values}
        return summary

if __name__ == "__main__":
    manager = AlertManager()
    manager.subscribe(ConsoleNotifier())
    manager.subscribe(EscalationNotifier())

    hub = TelemetryHub(
        rules=[
            ThresholdRule("motor_temp", 80),
            LowBatteryRule(20),
            RateOfChangeRule("battery", 2.0),
            StaleDataRule(30),
        ],
        alert_manager=manager,
    )

    hub.ingest(Reading("r1", "battery", 90, 0))
    hub.ingest(Reading("r1", "motor_temp", 60, 1))
    hub.ingest(Reading("r1", "battery", 70, 5))
    hub.ingest(Reading("r1", "motor_temp", 95, 6))
    hub.check_all(now=100)

    print(hub.fleet_summary())
@@ notes
**Issues in priority order:** (1) crash: every rule runs on every reading, and rules index `windows[sensor]` for sensors that haven't reported yet, raising `KeyError` on the very first reading; (2) crash: `raise_alert` used a `list` as a dict key, raising `TypeError: unhashable type`; (3) crash: `SlidingWindow.mean()` / `latest()` on an empty window raised `ZeroDivisionError` / `IndexError`; (4) crash: `RateOfChangeRule` with one reading (or equal timestamps) raised `ZeroDivisionError`; (5) crash: `resolve()` for an inactive alert raised `KeyError`; (6) wrong result: the window kept every reading forever (a memory leak), and `mean()` averaged the whole history instead of the last `size` readings; (7) wrong result: only *increases* were detected, so a fast battery drop never alerted; (8) wrong result: stale data never fired because `max_age * 1000` mixed milliseconds and seconds; (9) wrong result: escalation never worked, `critical_counts[id] += 1` raised `KeyError` on the first alert, silently swallowed by `except Exception: pass`; (10) wrong result: alerts were never resolved, so a robot that recovered and failed again never alerted again; (11) latent: out-of-order readings went to the end of the window, so `latest()` and the rate were wrong; (12) latent: `AlertManager(notifiers=[])` is a mutable default, shared by every manager; (13) latent: the bare `except Exception: pass` hid real bugs (see #9) instead of logging them.

**Good parts to mention:** the `Rule` base class is the Strategy pattern, notifiers are the Observer pattern, and new rules can be added without touching the hub.

<details><summary>Which design patterns are used here?</summary>

The `Rule` base class is Strategy (each rule is an interchangeable "how do I check this reading" object). Notifiers are Observer (the alert manager publishes, notifiers subscribe and react).
</details>

<details><summary>Why is <code>except Exception: pass</code> dangerous? What would you do instead?</summary>

It hides every failure, including the bugs you need to know about (here, a `KeyError` in `EscalationNotifier`). Log the exception and keep going so one bad notifier doesn't hide problems in another.
</details>

<details><summary><code>ThresholdRule</code> uses the mean. A single reading of 95 after a 60 doesn't alert. Is that right?</summary>

It depends on the spec: a mean smooths out spikes, so a brief spike is tolerated but a sustained one isn't. If a single extreme reading should always alert, you'd add a separate rule that checks `latest()` directly. Worth raising with the interviewer rather than silently guessing.
</details>

<details><summary>How would you add a new rule without changing the hub?</summary>

Subclass `Rule` and pass an instance into the `rules` list the hub is constructed with. The hub only ever calls `rule.check(...)`, so it never needs to know about the new rule's type.
</details>
@@@
title: Mock 8 · Traffic & zone reservations
kind: mock
time: 60 min
timer: 60
file: traffic.py
@@ prompt
**Context:** robots must reserve a zone (aisle, intersection, dock) before entering it. At most `capacity` robots may be inside a zone at once. Reservations cover `[start, end)`: a robot leaving at `t=10` and another entering at `t=10` do **not** conflict. A point on a zone's edge counts as inside the zone. Robots move along straight segments at constant speed (m/s).

**Your tasks**

1. Run it. Notice the reservations print as `{{}}`: two robots on the same route were both allowed. Why?
2. Fix the crashes and the reservation logic. Check every comparison against the spec in the docstring.
3. Tests: back-to-back reservations, capacity limits, travel time, a position after the route ends, a failed plan.
@@ starter
"""Warehouse traffic controller.

Robots must reserve a zone (aisle, intersection, dock) before entering it.
At most `capacity` robots may be inside a zone at the same time.
Reservations cover a time interval [start, end) in seconds: a robot leaving
at t=10 and another entering at t=10 do NOT conflict.
A point on a zone's edge counts as inside the zone.
Robots move along straight segments at constant speed (m/s).
"""
from __future__ import annotations

import math
from dataclasses import dataclass

# --------------------------------------------------------------------- geometry

@dataclass(frozen=True)
class Rect:
    x_min: float
    y_min: float
    x_max: float
    y_max: float

    def contains(self, p):
        x, y = p
        return self.x_min < x < self.x_max and self.y_min < y < self.y_max

    def overlaps(self, other):
        return (self.x_min <= other.x_max and other.x_min <= self.x_max
                and self.y_min <= other.y_max and other.y_min <= self.y_max)

    def area(self):
        return (self.x_max - self.x_min) * (self.y_max - self.y_min)

# ----------------------------------------------------------------------- models

@dataclass
class Zone:
    id: str
    bounds: Rect
    capacity: int = 1

@dataclass
class Reservation:
    robot_id: str
    zone_id: str
    start: float
    end: float

    def overlaps(self, start, end):
        return self.start <= end and start <= self.end

# ---------------------------------------------------------------- reservations

class ReservationBook:
    def __init__(self, zones):
        self.zones = {z.id: z for z in zones}
        self.reservations = {}            # zone_id -> list[Reservation]

    def reserve(self, robot_id, zone_id, start, end):
        if end < start:
            raise ValueError("end before start")
        zone = self.zones[zone_id]
        existing = self.reservations.get(zone_id, [])
        overlapping = [r for r in existing if r.overlaps(start, end)]
        if len(overlapping) > zone.capacity:
            return None
        res = Reservation(robot_id, zone_id, start, end)
        existing.append(res)
        return res

    def release(self, robot_id, zone_id):
        for r in self.reservations[zone_id]:
            if r.robot_id == robot_id:
                self.reservations[zone_id].remove(r)

    def occupancy(self, zone_id, t):
        return sum(1 for r in self.reservations.get(zone_id, []) if r.start <= t <= r.end)

# ----------------------------------------------------------------------- motion

class Motion:
    """Moves a robot along waypoints at constant speed (m/s), starting at t=0."""

    def __init__(self, waypoints, speed):
        self.waypoints = waypoints
        self.speed = speed

    def segment_lengths(self):
        return [math.dist(a, b) for a, b in zip(self.waypoints, self.waypoints[1:])]

    def total_time(self):
        return sum(self.segment_lengths()) * self.speed

    def position_at(self, t):
        remaining = t * self.speed
        segments = zip(self.waypoints, self.waypoints[1:])
        for (a, b), length in zip(segments, self.segment_lengths()):
            if remaining <= length:
                ratio = remaining / length
                return (a[0] + (b[0] - a[0]) * ratio, a[1] + (b[1] - a[1]) * ratio)
            remaining -= length

    def time_in_rect(self, rect, dt=0.1):
        """Return (enter, exit) for the first visit to rect, or None."""
        t, enter = 0.0, None
        while t <= self.total_time():
            inside = rect.contains(self.position_at(t))
            if inside and enter is None:
                enter = t
            if not inside and enter is not None:
                return enter, t
            t += dt
        return (enter, self.total_time()) if enter is not None else None

# ------------------------------------------------------------------- zone map

class ZoneMap:
    """Looks up zones by position and reports how busy they are."""

    def __init__(self, zones):
        self.zones = zones
        self._check_no_overlaps()

    def _check_no_overlaps(self):
        for i, a in enumerate(self.zones):
            for b in self.zones[i:]:
                if a.bounds.overlaps(b.bounds):
                    raise ValueError(f"{a.id} overlaps {b.id}")

    def zone_at(self, p):
        for z in self.zones:
            if z.bounds.contains(p):
                return z

    def utilization(self, book, t_start, t_end):
        """Fraction of [t_start, t_end) during which each zone is reserved."""
        report = {}
        for z in self.zones:
            busy = sum(r.end - r.start for r in book.reservations.get(z.id, []))
            report[z.id] = busy / (t_end - t_start)
        return report

# ------------------------------------------------------------------- controller

class TrafficController:
    def __init__(self, zones, book=None):
        self.zones = zones
        self.book = book or ReservationBook(zones)
        self.plans = {}                   # robot_id -> (motion, start_time, reservations)

    def plan(self, robot_id, waypoints, speed, start_time=0.0):
        motion = Motion(waypoints, speed)
        reserved = []
        for zone in self.zones:
            window = motion.time_in_rect(zone.bounds)
            if window is None:
                continue
            enter, exit_ = window
            res = self.book.reserve(robot_id, zone.id, start_time + enter, start_time + exit_)
            if res is None:
                return False
            reserved.append(res)
        self.plans[robot_id] = (motion, start_time, reserved)
        return True

    def robots_in_zone(self, zone_id, t):
        zone = self.book.zones[zone_id]
        result = []
        for robot_id, (motion, start, _) in self.plans.items():
            if zone.bounds.contains(motion.position_at(t - start)):
                result.append(robot_id)
        return result

if __name__ == "__main__":
    zones = [
        Zone("aisle_A", Rect(0, 0, 10, 2), capacity=2),
        Zone("cross_1", Rect(10, 0, 12, 2), capacity=1),
    ]
    tc = TrafficController(zones)

    route = [(0, 1), (11, 1), (11, 10)]
    print("route time (expected 10s):", Motion(route, speed=2.0).total_time())
    print("r1 planned:", tc.plan("r1", route, speed=2.0))
    print("r2 planned:", tc.plan("r2", route, speed=2.0, start_time=1.0))
    print("reservations:", tc.book.reservations)
    print("in cross_1 at t=30:", tc.robots_in_zone("cross_1", 30))
    print("zone at (11, 1):", ZoneMap(zones).zone_at((11, 1)))
@@ tests
def test_total_time_is_distance_over_speed():
    motion = Motion([(0, 0), (10, 0)], speed=2.0)
    assert motion.total_time() == 5.0

def test_back_to_back_reservations_do_not_conflict():
    book = ReservationBook([Zone("z1", Rect(0, 0, 5, 5), capacity=1)])
    assert book.reserve("r1", "z1", 0, 10) is not None
    assert book.reserve("r2", "z1", 10, 20) is not None

def test_overlapping_reservations_beyond_capacity_are_rejected():
    book = ReservationBook([Zone("z1", Rect(0, 0, 5, 5), capacity=1)])
    book.reserve("r1", "z1", 0, 10)
    assert book.reserve("r2", "z1", 5, 15) is None

def test_capacity_above_one_allows_simultaneous_reservations():
    book = ReservationBook([Zone("z1", Rect(0, 0, 5, 5), capacity=2)])
    book.reserve("r1", "z1", 0, 10)
    assert book.reserve("r2", "z1", 0, 10) is not None
    assert book.reserve("r3", "z1", 0, 10) is None

def test_position_after_the_route_ends_stays_at_the_final_waypoint():
    motion = Motion([(0, 0), (10, 0)], speed=2.0)
    assert motion.position_at(100) == (10, 0)

def test_robots_in_zone_does_not_crash_long_after_the_route_ends():
    zones = [Zone("z1", Rect(0, 0, 5, 5), capacity=2)]
    tc = TrafficController(zones)
    tc.plan("r1", [(1, 1), (4, 1)], speed=1.0)
    assert tc.robots_in_zone("z1", 1000) == ["r1"]

def test_a_failed_plan_releases_its_partial_reservations():
    zones = [Zone("z1", Rect(0, 0, 5, 5), capacity=1), Zone("z2", Rect(10, 0, 15, 5), capacity=1)]
    tc = TrafficController(zones)
    assert tc.plan("r1", [(1, 1), (1, 1), (11, 1)], speed=1.0) is True
    ok = tc.plan("r2", [(1, 1), (1, 1), (11, 1)], speed=1.0)
    assert ok is False
    assert "r2" not in tc.plans
    assert len(tc.book.reservations["z1"]) == 1

def test_reservations_are_actually_stored():
    book = ReservationBook([Zone("z1", Rect(0, 0, 5, 5), capacity=1)])
    book.reserve("r1", "z1", 0, 10)
    assert len(book.reservations["z1"]) == 1

def test_release_for_an_unreserved_zone_does_not_crash():
    book = ReservationBook([Zone("z1", Rect(0, 0, 5, 5), capacity=1)])
    book.release("r1", "z1")

def test_touching_zones_do_not_count_as_overlapping():
    zones = [Zone("a", Rect(0, 0, 10, 2)), Zone("b", Rect(10, 0, 12, 2))]
    zmap = ZoneMap(zones)   # must not raise
    assert zmap.zones == zones

def test_point_on_a_shared_edge_counts_as_inside_both_zones():
    assert Rect(0, 0, 10, 2).contains((10, 1)) is True
    assert Rect(10, 0, 12, 2).contains((10, 1)) is True

def test_occupancy_excludes_the_end_instant():
    book = ReservationBook([Zone("z1", Rect(0, 0, 5, 5), capacity=1)])
    book.reserve("r1", "z1", 0, 10)
    assert book.occupancy("z1", 5) == 1
    assert book.occupancy("z1", 10) == 0
@@ solution
"""Warehouse traffic controller.

Robots must reserve a zone (aisle, intersection, dock) before entering it.
At most `capacity` robots may be inside a zone at the same time.
Reservations cover a time interval [start, end) in seconds: a robot leaving
at t=10 and another entering at t=10 do NOT conflict.
A point on a zone's edge counts as inside the zone.
Robots move along straight segments at constant speed (m/s).
"""
from __future__ import annotations

import math
from dataclasses import dataclass

# --------------------------------------------------------------------- geometry

@dataclass(frozen=True)
class Rect:
    x_min: float
    y_min: float
    x_max: float
    y_max: float

    def contains(self, p):
        x, y = p
        return self.x_min <= x <= self.x_max and self.y_min <= y <= self.y_max   # fix: edge counts as inside

    def overlaps(self, other):
        return (self.x_min < other.x_max and other.x_min < self.x_max
                and self.y_min < other.y_max and other.y_min < self.y_max)       # fix: touching edges don't overlap

    def area(self):
        return (self.x_max - self.x_min) * (self.y_max - self.y_min)

# ----------------------------------------------------------------------- models

@dataclass
class Zone:
    id: str
    bounds: Rect
    capacity: int = 1

@dataclass
class Reservation:
    robot_id: str
    zone_id: str
    start: float
    end: float

    def overlaps(self, start, end):
        return self.start < end and start < self.end   # fix: [start, end) touching intervals don't conflict

# ---------------------------------------------------------------- reservations

class ReservationBook:
    def __init__(self, zones):
        self.zones = {z.id: z for z in zones}
        self.reservations = {}            # zone_id -> list[Reservation]

    def reserve(self, robot_id, zone_id, start, end):
        if end < start:
            raise ValueError("end before start")
        zone = self.zones[zone_id]
        existing = self.reservations.setdefault(zone_id, [])   # fix: actually store the list
        overlapping = [r for r in existing if r.overlaps(start, end)]
        if len(overlapping) >= zone.capacity:                  # fix: capacity is a hard cap, not "cap + 1"
            return None
        res = Reservation(robot_id, zone_id, start, end)
        existing.append(res)
        return res

    def release(self, robot_id, zone_id):
        existing = self.reservations.get(zone_id, [])          # fix: no KeyError for an unreserved zone
        self.reservations[zone_id] = [r for r in existing if r.robot_id != robot_id]   # fix: no remove-while-iterating

    def occupancy(self, zone_id, t):
        return sum(1 for r in self.reservations.get(zone_id, []) if r.start <= t < r.end)   # fix: half-open interval

# ----------------------------------------------------------------------- motion

class Motion:
    """Moves a robot along waypoints at constant speed (m/s), starting at t=0."""

    def __init__(self, waypoints, speed):
        self.waypoints = waypoints
        self.speed = speed

    def segment_lengths(self):
        return [math.dist(a, b) for a, b in zip(self.waypoints, self.waypoints[1:])]

    def total_time(self):
        return sum(self.segment_lengths()) / self.speed    # fix: time = distance / speed, not distance * speed

    def position_at(self, t):
        if t <= 0:
            return self.waypoints[0]                        # fix: clamp before the route starts
        remaining = t * self.speed
        segments = list(zip(self.waypoints, self.waypoints[1:]))
        for (a, b), length in zip(segments, self.segment_lengths()):
            if remaining <= length:
                ratio = remaining / length if length else 0
                return (a[0] + (b[0] - a[0]) * ratio, a[1] + (b[1] - a[1]) * ratio)
            remaining -= length
        return self.waypoints[-1]                           # fix: clamp after the route ends

    def time_in_rect(self, rect, dt=0.1):
        """Return (enter, exit) for the first visit to rect, or None."""
        t, enter = 0.0, None
        while t <= self.total_time():
            inside = rect.contains(self.position_at(t))
            if inside and enter is None:
                enter = t
            if not inside and enter is not None:
                return enter, t
            t += dt
        return (enter, self.total_time()) if enter is not None else None

# ------------------------------------------------------------------- zone map

class ZoneMap:
    """Looks up zones by position and reports how busy they are."""

    def __init__(self, zones):
        self.zones = zones
        self._check_no_overlaps()

    def _check_no_overlaps(self):
        for i, a in enumerate(self.zones):
            for b in self.zones[i + 1:]:                     # fix: don't compare a zone against itself
                if a.bounds.overlaps(b.bounds):
                    raise ValueError(f"{a.id} overlaps {b.id}")

    def zone_at(self, p):
        for z in self.zones:
            if z.bounds.contains(p):
                return z
        return None

    def utilization(self, book, t_start, t_end):
        """Fraction of [t_start, t_end) during which each zone is reserved."""
        report = {}
        for z in self.zones:
            busy = sum(r.end - r.start for r in book.reservations.get(z.id, []))
            report[z.id] = busy / (t_end - t_start)
        return report

# ------------------------------------------------------------------- controller

class TrafficController:
    def __init__(self, zones, book=None):
        self.zones = zones
        self.book = book or ReservationBook(zones)
        self.plans = {}                   # robot_id -> (motion, start_time, reservations)

    def plan(self, robot_id, waypoints, speed, start_time=0.0):
        motion = Motion(waypoints, speed)
        reserved = []
        for zone in self.zones:
            window = motion.time_in_rect(zone.bounds)
            if window is None:
                continue
            enter, exit_ = window
            res = self.book.reserve(robot_id, zone.id, start_time + enter, start_time + exit_)
            if res is None:
                for r in reserved:                            # fix: don't leave partial reservations behind
                    self.book.release(robot_id, r.zone_id)
                return False
            reserved.append(res)
        self.plans[robot_id] = (motion, start_time, reserved)
        return True

    def robots_in_zone(self, zone_id, t):
        zone = self.book.zones[zone_id]
        result = []
        for robot_id, (motion, start, _) in self.plans.items():
            if zone.bounds.contains(motion.position_at(t - start)):
                result.append(robot_id)
        return result

if __name__ == "__main__":
    zones = [
        Zone("aisle_A", Rect(0, 0, 10, 2), capacity=2),
        Zone("cross_1", Rect(10, 0, 12, 2), capacity=1),
    ]
    tc = TrafficController(zones)

    route = [(0, 1), (11, 1), (11, 10)]
    print("route time (expected 10s):", Motion(route, speed=2.0).total_time())
    print("r1 planned:", tc.plan("r1", route, speed=2.0))
    print("r2 planned:", tc.plan("r2", route, speed=2.0, start_time=1.0))
    print("reservations:", tc.book.reservations)
    print("in cross_1 at t=30:", tc.robots_in_zone("cross_1", 30))
    print("zone at (11, 1):", ZoneMap(zones).zone_at((11, 1)))
@@ notes
**Issues in priority order:** (1) crash: `ZoneMap._check_no_overlaps` compared every zone against itself (`self.zones[i:]` instead of `self.zones[i + 1:]`), so it raised on **any** zone list; (2) crash: `Motion.position_at` returned `None` once `t` passed the end of the route, crashing the very next `.contains()` call; (3) wrong result: `total_time` multiplied distance by speed instead of dividing by it (distance ÷ speed = time); (4) wrong result (the headline bug): `reserve()` read the zone's reservation list with `.get(zone_id, [])` but never stored it back, so nothing was ever actually saved — every zone looked empty and every reservation "succeeded"; (5) wrong result: the capacity check used `>` instead of `>=`, letting one too many robots into a zone; (6) wrong result: `Reservation.overlaps` used `<=` on both sides, so back-to-back reservations (leaving at `t=10`, entering at `t=10`) were wrongly flagged as conflicting; (7) wrong result: `Rect.contains` used strict `<`, so a point exactly on a zone's edge didn't count as inside it, against the spec; (8) wrong result: `Rect.overlaps` used `<=`, so two zones that only touch at an edge were wrongly flagged as overlapping; (9) latent: `release()` raised `KeyError` for a zone with no reservations yet, and removed from a list while iterating over it; (10) latent: a `plan()` that failed partway left its earlier zone reservations in the book forever.

**Design (mention, don't necessarily fix):** `time_in_rect` samples every `dt=0.1s`, so it can miss a zone the robot passes through very quickly; `time_in_rect` only reports the *first* visit to a zone, so a route that re-enters the same zone later isn't fully tracked.

<details><summary>What's the difference between <code>[start, end)</code> and <code>[start, end]</code>? Why does it matter here?</summary>

`[start, end)` excludes the end instant, so a robot leaving a zone at `t=10` and another entering at `t=10` don't conflict. With an inclusive `[start, end]`, that same handoff would be wrongly rejected as a capacity violation.
</details>

<details><summary>Why might sampling every 0.1s miss a zone? How else could you compute entry and exit times?</summary>

A robot moving fast enough can cross a narrow zone between two samples. Instead of sampling, solve directly: find where the straight-line segment intersects each edge of the rectangle and compute the exact entry/exit times from the segment's speed and length.
</details>

<details><summary>If <code>plan()</code> fails halfway, what state is the system left in?</summary>

Without a fix, earlier zones in the route stay reserved even though the robot was never actually scheduled: a silent resource leak. The fix releases every reservation made so far for that robot before returning `False`.
</details>

<details><summary>A robot at (10, 1) is on the edge of two zones. Which one is it in?</summary>

With an inclusive `contains()`, both zones technically contain that point. `zone_at()` resolves the tie by returning whichever zone comes first in the list, which is a reasonable, simple call to make, as long as it's documented and consistent.
</details>
```
## Your final summary template

Use this in the last 5 minutes of every mock and every real interview:

> "The code is a **[what it does]**. I found **[N] issues**. The critical ones were **[crashes]**, then **[wrong results]**. I fixed them in that order and added tests for **[cases]**. I also noticed **[design/readability issues]**. With more time I'd **[extension / performance / types / enum]**."

## After the mocks

- Re-do any day whose exercises felt slow, especially **Day 1** (data structures) and **Day 5** (bugs).
- Re-build the Day 4 system from scratch once more, in under 40 minutes.
- Re-read the Day 6 quick-fire answers out loud the morning of the interview.
