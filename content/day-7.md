# Mock interview

Today is the real thing: one 60-minute interview. You get a small fleet codebase with bugs in it. Once it works, the interviewer adds new requirements one at a time, and each stage unlocks when the previous one passes **Check**.

## Rules

- Start the 60-minute timer and don't stop it.
- AI assistants off. Docs are fine for syntax only.
- Talk out loud the whole time. Record yourself if you can.
- No hints. Open the solution only when the time is up.

## Timeline

| Time | What to do |
|---|---|
| 0–5 min | Read the code. Explain what it does. Run it. |
| 5–20 min | Stage 1: list the bugs out loud, then fix them one at a time. |
| 20–55 min | Stages 2–4: one new requirement at a time. Run after every change. |
| 55–60 min | Summarise what you changed and what you'd do next. |

## The interview

```exercise
title: Delivery fleet
kind: mock
time: 60 min
timer: 60
@@ prompt
You've joined a team that runs delivery robots. This is their fleet code. Requirements arrive one stage at a time: pass **Check** to get the next one.
@@ stage Fix the fleet
Orders go to the nearest idle robot, oldest order first. `dispatch()` returns `(robot_id, order_id)`, or `None` if no robot is idle, and the order waits. `deliver(robot_id)` moves the robot to the order's location, adds the order to the robot's `history` and frees the robot.

Walk through the code and run it. It has a few bugs: find them, explain them, and fix them.
@@ stage Battery rule
Right now a robot with an empty battery still takes orders. Robots below 20% battery can't take orders, and delivering uses 1% battery per metre travelled.
@@ main
fleet = Fleet()
fleet.add_robot(Robot("R1", (0, 0), battery=15))
fleet.add_robot(Robot("R2", (0, 40)))
fleet.add_order(Order("O1", (0, 10)))

print(fleet.dispatch())                  # ('R2', 'O1')
fleet.deliver("R2")
print(fleet.get_robot("R2").battery)     # 70.0
print(fleet.get_robot("R2").pos)         # (0, 10)
@@ stage Robot types
We're adding drones. Ground robots drive on a grid, so their distance is `|dx| + |dy|`. Drones fly straight, so theirs is the straight-line distance.

Add a `distance_to(location)` method to `Robot`, and a `Drone` subclass that overrides it. The fleet should use it both to choose a robot and to work out battery use.
@@ main
fleet = Fleet()
fleet.add_robot(Robot("R1", (0, 0)))
fleet.add_robot(Drone("D1", (6, 8)))
fleet.add_order(Order("O1", (3, 4)))

print(Robot("R9", (0, 0)).distance_to((3, 4)))   # 7
print(fleet.dispatch())                          # ('D1', 'O1')
fleet.deliver("D1")
print(fleet.get_robot("D1").battery)             # 95.0
@@ stage Clear errors
Right now a bad call to `deliver()` crashes deep inside the fleet. Add a `FleetError` base class with two subclasses: `UnknownRobotError` when the id isn't in the fleet, and `NoOrderError` when the robot has no order. Use the robot id as the message.
@@ main
fleet = Fleet()
fleet.add_robot(Robot("R1", (0, 0)))

for robot_id in ["R9", "R1"]:
    try:
        fleet.deliver(robot_id)
    except FleetError as e:
        print(type(e).__name__, e)   # UnknownRobotError R9, then NoOrderError R1
@@ starter
# --- models
import math
from dataclasses import dataclass


@dataclass
class Order:
    id: str
    location: tuple


class Robot:
    def __init__(self, robot_id, pos, battery=100, history=[]):
        self.id = robot_id
        self.pos = pos
        self.battery = battery
        self.order = None
        self.history = history


# --- fleet
import math


class Fleet:
    def __init__(self):
        self.robots = {}
        self.orders = []

    def add_robot(self, robot):
        self.robots[robot.id] = robot

    def add_order(self, order):
        self.orders.append(order)

    def get_robot(self, robot_id):
        return self.robots.get(robot_id)

    def nearest_idle(self, location):
        best = None
        best_d = 0
        for robot in self.robots.values():
            if robot.order is None:
                d = math.dist(robot.pos, location)
                if d < best_d:
                    best, best_d = robot, d
        return best

    def dispatch(self):
        if not self.orders:
            return None
        order = self.orders[0]
        robot = self.nearest_idle(order.location)
        robot.order = order
        self.orders.pop(0)
        return robot.id, order.id

    def deliver(self, robot_id):
        robot = self.robots[robot_id]
        robot.pos = robot.order.location
        robot.history.append(robot.order.id)


# --- main
fleet = Fleet()
fleet.add_robot(Robot("R1", (0, 0)))
fleet.add_robot(Robot("R2", (10, 10)))
fleet.add_order(Order("O1", (9, 9)))
fleet.add_order(Order("O2", (1, 1)))
fleet.add_order(Order("O3", (5, 5)))

print(fleet.dispatch())                  # ('R2', 'O1')
print(fleet.dispatch())                  # ('R1', 'O2')
print(fleet.dispatch())                  # None: no robot is idle
fleet.deliver("R2")
print(fleet.get_robot("R2").history)     # ['O1']
print(fleet.get_robot("R1").history)     # []
print(fleet.dispatch())                  # ('R2', 'O3')
@@ tests
def make_fleet(*robots):
    f = Fleet()
    for r in robots:
        f.add_robot(r)
    return f

def test_1_robots_have_their_own_history():
    a, b = Robot("R1", (0, 0)), Robot("R2", (0, 0))
    a.history.append("O1")
    assert b.history == []

def test_1_nearest_idle_robot_gets_the_order():
    f = make_fleet(Robot("R1", (0, 0)), Robot("R2", (10, 0)))
    f.add_order(Order("O1", (9, 0)))
    assert f.dispatch() == ("R2", "O1")

def test_1_oldest_order_first():
    f = make_fleet(Robot("R1", (0, 0)))
    f.add_order(Order("O1", (1, 0)))
    f.add_order(Order("O2", (2, 0)))
    assert f.dispatch() == ("R1", "O1")

def test_1_order_waits_for_an_idle_robot():
    f = make_fleet(Robot("R1", (0, 0)))
    f.add_order(Order("O1", (1, 0)))
    f.add_order(Order("O2", (2, 0)))
    f.dispatch()
    assert f.dispatch() is None
    assert [o.id for o in f.orders] == ["O2"]

def test_1_delivery_frees_the_robot():
    f = make_fleet(Robot("R1", (0, 0)))
    f.add_order(Order("O1", (3, 0)))
    f.dispatch()
    f.deliver("R1")
    r = f.get_robot("R1")
    assert (r.pos, r.order, r.history) == ((3, 0), None, ["O1"])
    f.add_order(Order("O2", (0, 0)))
    assert f.dispatch() == ("R1", "O2")

def test_2_low_battery_robot_is_skipped():
    f = make_fleet(Robot("R1", (0, 0), battery=10), Robot("R2", (5, 0)))
    f.add_order(Order("O1", (0, 0)))
    assert f.dispatch() == ("R2", "O1")

def test_2_twenty_percent_is_enough():
    f = make_fleet(Robot("R1", (0, 0), battery=20))
    f.add_order(Order("O1", (1, 0)))
    assert f.dispatch() == ("R1", "O1")

def test_2_order_waits_when_every_battery_is_low():
    f = make_fleet(Robot("R1", (0, 0), battery=19))
    f.add_order(Order("O1", (1, 0)))
    assert f.dispatch() is None

def test_2_delivery_uses_battery():
    f = make_fleet(Robot("R1", (0, 0)))
    f.add_order(Order("O1", (0, 30)))
    f.dispatch()
    f.deliver("R1")
    assert f.get_robot("R1").battery == 70

def test_3_ground_robot_uses_grid_distance():
    assert Robot("R1", (0, 0)).distance_to((3, 4)) == 7

def test_3_drone_flies_straight():
    d = Drone("D1", (0, 0))
    assert isinstance(d, Robot)
    assert d.distance_to((3, 4)) == 5

def test_3_closest_by_its_own_distance():
    f = make_fleet(Robot("R1", (0, 0)), Drone("D1", (6, 8)))
    f.add_order(Order("O1", (3, 4)))
    assert f.dispatch() == ("D1", "O1")

def test_3_battery_uses_each_robots_distance():
    f = make_fleet(Robot("R1", (0, 0)))
    f.add_order(Order("O1", (3, 4)))
    f.dispatch()
    f.deliver("R1")
    assert f.get_robot("R1").battery == 93

def test_4_unknown_robot_raises():
    with raises(UnknownRobotError):
        make_fleet().deliver("R9")

def test_4_deliver_without_an_order_raises():
    with raises(NoOrderError):
        make_fleet(Robot("R1", (0, 0))).deliver("R1")

def test_4_errors_share_a_base_class():
    assert issubclass(UnknownRobotError, FleetError)
    assert issubclass(NoOrderError, FleetError)

def test_4_message_is_the_robot_id():
    try:
        make_fleet().deliver("R9")
    except FleetError as e:
        assert str(e) == "R9"
    else:
        raise AssertionError("expected a FleetError")
@@ solution
# --- models
import math
from dataclasses import dataclass


@dataclass
class Order:
    id: str
    location: tuple


class Robot:
    def __init__(self, robot_id, pos, battery=100, history=None):
        self.id = robot_id
        self.pos = pos
        self.battery = battery
        self.order = None
        self.history = history if history is not None else []

    def distance_to(self, location):
        return abs(self.pos[0] - location[0]) + abs(self.pos[1] - location[1])


class Drone(Robot):
    def distance_to(self, location):
        return math.dist(self.pos, location)


# --- fleet
import math


class FleetError(Exception):
    pass


class UnknownRobotError(FleetError):
    pass


class NoOrderError(FleetError):
    pass


class Fleet:
    MIN_BATTERY = 20

    def __init__(self):
        self.robots = {}
        self.orders = []

    def add_robot(self, robot):
        self.robots[robot.id] = robot

    def add_order(self, order):
        self.orders.append(order)

    def get_robot(self, robot_id):
        return self.robots.get(robot_id)

    def nearest_idle(self, location):
        best = None
        best_d = math.inf
        for robot in self.robots.values():
            if robot.order is None and robot.battery >= self.MIN_BATTERY:
                d = robot.distance_to(location)
                if d < best_d:
                    best, best_d = robot, d
        return best

    def dispatch(self):
        if not self.orders:
            return None
        order = self.orders[0]
        robot = self.nearest_idle(order.location)
        if robot is None:
            return None
        robot.order = order
        self.orders.pop(0)
        return robot.id, order.id

    def deliver(self, robot_id):
        robot = self.robots.get(robot_id)
        if robot is None:
            raise UnknownRobotError(robot_id)
        if robot.order is None:
            raise NoOrderError(robot_id)
        robot.battery -= robot.distance_to(robot.order.location)
        robot.pos = robot.order.location
        robot.history.append(robot.order.id)
        robot.order = None


# --- main
fleet = Fleet()
fleet.add_robot(Robot("R1", (0, 0)))

for robot_id in ["R9", "R1"]:
    try:
        fleet.deliver(robot_id)
    except FleetError as e:
        print(type(e).__name__, e)
@@ notes
**Stage 1 bugs:** (1) `best_d = 0`, so no robot is ever closer and `nearest_idle` always returns `None`; (2) `dispatch` doesn't check for `None`, so it crashes when no robot is idle; (3) `deliver` never sets `robot.order = None`, so the robot stays busy; (4) the mutable default `history=[]` is shared by every robot.
@@ followup
<details><summary>With 10,000 orders and 500 robots, what gets slow?</summary>

`orders.pop(0)` is O(n), so use a `deque`. `nearest_idle` checks every robot for every order, so keep idle robots in a set, or index them by area.
</details>

<details><summary>Two dispatchers run at the same time. What can go wrong?</summary>

Both can pick the same idle robot before either marks it busy. Put a lock around `dispatch()`, or run a single dispatcher fed by a queue.
</details>

<details><summary>How would you test <code>deliver()</code> without a real robot?</summary>

The fleet only needs objects with `pos`, `battery` and `distance_to`, so tests can pass in fakes, as with dependency injection on Day 3.
</details>

<details><summary>What would you improve with more time?</summary>

An `Enum` for robot status, type hints, a `deque` for orders, and a `Rule` class so the choice of robot can be swapped (the Strategy pattern).
</details>
```
