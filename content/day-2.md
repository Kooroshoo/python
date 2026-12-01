# Object-oriented programming

Most interview code is a handful of small classes. Learn to write them cleanly, and when to inherit or compose.

## Overview

| Concept | Use for | Syntax |
|---|---|---|
| Class | Bundling data and behaviour | `class`, `__init__`, `self` |
| Encapsulation | Protecting an object's data | `_name`, `@property` |
| Inheritance | Reusing a parent ("is-a") | `class Drone(Robot)`, `super()` |
| Abstraction | Requiring methods in subclasses | `ABC`, `@abstractmethod` |
| Polymorphism | Same call, different behaviour | `robot.speed()` on any robot type |
| Composition | Reusing parts ("has-a") | `self.battery = Battery()` |
| Dunder methods | Methods Python calls for you | `__init__`, `__repr__`, `__eq__` |
| Class and static methods | Methods that belong to the class | `@classmethod`, `@staticmethod` |

**Not needed:** metaclasses, `__slots__`, multiple inheritance and descriptors.

## Core concepts

### Class: a blueprint for objects

A class is a blueprint. An object is an instance created from that blueprint.

#### Using a class

```python
class Robot:
    def __init__(self, robot_id):
        self.id = robot_id

    def start(self):
        return f"{self.id} started"

robot = Robot("R1")

print(robot.id)        # R1
print(robot.start())   # R1 started
```

`__init__` sets up each new object. `self` is the object itself.

---

### Encapsulation: protect the data

Encapsulation hides an object's data and only lets it change through its own methods.

#### Using an underscore

```python
class Robot:
    def __init__(self):
        self._load = 0

    def get_load(self):
        return self._load

    def set_load(self, value):
        self._load = value

robot = Robot()
robot.set_load(5)

print(robot.get_load())   # 5
```

Python has no private variables. `_load` is private only by convention: outside code can still change it.

#### Using `@property` (preferred)

```python
class Robot:
    def __init__(self):
        self._load = 0

    @property
    def load(self):
        return self._load

    @load.setter
    def load(self, value):
        self._load = value

robot = Robot()
robot.load = 5

print(robot.load)   # 5
```

`@property` replaces `get_load()` and `@load.setter` replaces `set_load()`: use `robot.load` like an attribute.

---

### Inheritance: reuse a parent

Inheritance lets a child class reuse attributes and methods from a parent class.

#### Using a subclass

```python
class Robot:
    def __init__(self, robot_id):
        self.id = robot_id

    def start(self):
        return f"{self.id} started"

class Drone(Robot):
    def __init__(self, robot_id, altitude):
        super().__init__(robot_id)
        self.altitude = altitude

d = Drone("D1", 30)

print(d.start())    # D1 started
print(d.altitude)   # 30
```

`super().__init__()` calls the parent's `__init__`. You only need it when the child has its own `__init__`.

---

### Abstraction: require methods

A base class can require every subclass to implement certain methods.

#### Using `ABC`

```python
from abc import ABC, abstractmethod

class Robot(ABC):
    @abstractmethod
    def speed(self):
        pass

class Forklift(Robot):
    def speed(self):
        return 1.5

print(Forklift().speed())   # 1.5
# Robot()                   # TypeError: can't instantiate abstract class
```

You can't create a `Robot` directly, and a subclass that skips `speed()` fails the same way.

---

### Polymorphism: same call, different behaviour

Polymorphism lets you call the same method on different objects, and each one runs its own version.

#### Using subclasses

```python
class Robot:
    def speed(self):
        return 1.0

class Forklift(Robot):
    def speed(self):
        return 1.5

class Drone(Robot):
    def speed(self):
        return 5.0

for robot in [Forklift(), Drone()]:
    print(robot.speed())   # 1.5, then 5.0
```

Each robot runs its own `speed()`, so no type checks are needed.

---

### Composition: has-a instead of is-a

Build an object from smaller parts instead of inheriting. A robot **has a** battery; it isn't one.

#### Using a component

```python
class Battery:
    def __init__(self):
        self.level = 100

    def drain(self, amount):
        self.level -= amount

class Robot:
    def __init__(self, robot_id):
        self.id = robot_id
        self.battery = Battery()

    def drive(self, meters):
        self.battery.drain(meters * 0.5)

r = Robot("R1")
r.drive(40)
print(r.battery.level)   # 80.0
```

Prefer composition when you only want to reuse behaviour. Parts are easy to swap and test.

---

### Dunder methods: methods Python calls for you

Dunder methods run automatically when you use Python's built-in syntax.

#### Using `__init__`, `__repr__`, `__eq__`

```python
class Task:
    def __init__(self, task_id, priority):
        self.id = task_id
        self.priority = priority

    def __repr__(self):
        return f"Task({self.id!r}, {self.priority})"

    def __eq__(self, other):
        return self.id == other.id

task = Task("T1", 5)

print(task)                    # Task('T1', 5)
print(task == Task("T1", 9))   # True
```

`__repr__` controls what `print` shows. `__eq__` controls what `==` compares. Without them, you'd get `<Task object at 0x...>` and `False`.

---

### Class and static methods: methods without `self`

Most methods work on one object. Class and static methods belong to the class itself.

#### Using `@classmethod` and `@staticmethod`

```python
class Robot:
    def __init__(self, robot_id):
        self.id = robot_id

    @classmethod
    def from_dict(cls, data):
        return cls(data["id"])

    @staticmethod
    def is_valid_id(robot_id):
        return robot_id.startswith("R")

r = Robot.from_dict({"id": "R1"})

print(r.id)                      # R1
print(Robot.is_valid_id("X9"))   # False
```

A classmethod creates objects, like a second constructor. A staticmethod is a helper function.

## Exercises

```quiz
? What happens?
~~~
class Robot:
    def name():
        return "R1"

robot = Robot()
print(robot.name())
~~~
- `R1`
- `None`
* `TypeError`
- `AttributeError`
> Python passes the object as the first argument, so `name()` gets 1 argument but takes 0. Every method needs `self`.

? `load` is a `@property`. What does `print(robot.load())` do?
- Prints the load
- Prints `None`
* `TypeError: 'int' object is not callable`
- `AttributeError`
> A property is read like an attribute, without `()`: `robot.load` already returns the value.

? What happens when you run `robot.load = 5`?
~~~
class Robot:
    def __init__(self):
        self._load = 0

    @property
    def load(self):
        return self._load

    @load.setter
    def load(self, value):
        self.load = value
~~~
- `_load` becomes `5`
- Nothing; the value is ignored
* `RecursionError`
- `AttributeError`
> `self.load = value` calls the setter again, forever. The setter must write to `self._load`.

? What is printed?
~~~
class Robot:
    def __init__(self, robot_id):
        self.id = robot_id

    def start(self):
        return f"{self.id} started"

class Drone(Robot):
    def start(self):
        return super().start() + " and flying"

print(Drone("D1").start())
~~~
- `D1 started`
- `and flying`
* `D1 started and flying`
- `RecursionError`
> `super().start()` runs the parent's version, and `Drone` adds to it.

? What happens?
~~~
class Robot:
    def __init__(self, robot_id):
        self.id = robot_id

class Drone(Robot):
    def __init__(self, robot_id, altitude):
        self.altitude = altitude

drone = Drone("D1", 30)
print(drone.id)
~~~
- `D1`
- `None`
* `AttributeError`
- `30`
> `Drone`'s `__init__` replaces `Robot`'s, so `self.id` is never set. Call `super().__init__(robot_id)` first.

? With `class Drone(Robot)`, what does `isinstance(Drone("D1"), Robot)` return?
* `True`
- `False`
- `TypeError`
- It depends on `__init__`
> A `Drone` **is a** `Robot`, so it passes any check or function that expects a `Robot`.

? What happens?
~~~
class Robot(ABC):
    @abstractmethod
    def speed(self):
        pass

class Forklift(Robot):
    pass

Forklift()
~~~
- It creates a `Forklift` whose `speed()` returns `None`
* `TypeError`, because `Forklift` doesn't implement `speed()`
- `AttributeError` when `speed()` is called
- Nothing; abstract methods are optional
> A subclass must implement every abstract method before it can be created.

? What is printed?
~~~
class Robot:
    def speed(self):
        return 1.0

class Drone(Robot):
    def speed(self):
        return 5.0

class Boat(Robot):
    def sped(self):
        return 3.0

for robot in [Drone(), Boat()]:
    print(robot.speed())
~~~
- `5.0`, then `3.0`
* `5.0`, then `1.0`
- `5.0`, then `AttributeError`
- `1.0`, then `1.0`
> `Boat` misspelled `speed`, so it silently uses `Robot`'s version. Making `speed()` abstract would catch this bug.

? What is printed?
~~~
class Battery:
    def __init__(self):
        self.level = 100

class Robot:
    def __init__(self, battery=Battery()):
        self.battery = battery

a = Robot()
b = Robot()
a.battery.level -= 30
print(b.battery.level)
~~~
- `100`
* `70`
- `30`
- `AttributeError`
> The default `Battery()` is created once, when the class is defined, so every robot shares it. Create it inside `__init__`: `self.battery = Battery()`.

? `Task` defines `__eq__` to compare IDs. What is printed?
~~~
tasks = [Task("T1", 5)]
print(Task("T1", 9) in tasks)
~~~
* `True`
- `False`
- `TypeError`
- `KeyError`
> `in` uses `__eq__`, so a different object with the same ID counts as found.

? `Robot.from_dict(data)` is called before any robot exists. Why can't it be a normal method?
- Normal methods can't take a dict
* A normal method needs an existing object as `self`
- Normal methods can't return objects
- It could be; `@classmethod` is just style
> There's no robot yet, so there's nothing to pass as `self`. A classmethod receives the class (`cls`) instead and creates the object.

? What happens?
~~~
class Robot:
    def __init__(self, robot_id):
        self.id = robot_id

    @staticmethod
    def describe():
        return f"Robot {self.id}"

print(Robot("R1").describe())
~~~
- `Robot R1`
- `Robot None`
* `NameError: name 'self' is not defined`
- `TypeError`
> A staticmethod gets no `self`, so it can't read the object's data. Use a normal method when you need `self`.
```

```drill
@@ title Code exercises
title: Bank account with validation
kind: build
time: 12 min
@@ prompt
Build `Account`:

- `Account(owner, balance=0)`. Raise `ValueError` if the starting balance is negative.
- `balance` is a **read-only property**: assigning to it must fail.
- `deposit(amount)` and `withdraw(amount)` raise `ValueError` for amounts ≤ 0. `withdraw` also raises `ValueError` if funds are insufficient.
- `history` is a list of `("deposit", amount)` / `("withdraw", amount)` tuples, **separate for each account**.
@@ starter
class Account:
    def __init__(self, owner, balance=0):
        self.owner = owner
        self.balance = balance

    def deposit(self, amount):
        pass

    def withdraw(self, amount):
        pass


acc = Account("ana", 100)
acc.deposit(50)
acc.withdraw(30)
print(acc.balance, acc.history)   # 120 [('deposit', 50), ('withdraw', 30)]
@@ tests
def test_deposit_and_withdraw():
    acc = Account("ana", 100)
    acc.deposit(50)
    acc.withdraw(30)
    assert acc.balance == 120

def test_history_is_recorded_in_order():
    acc = Account("ana")
    acc.deposit(10)
    acc.withdraw(4)
    assert acc.history == [("deposit", 10), ("withdraw", 4)]

def test_history_is_per_account():
    a, b = Account("a"), Account("b")
    a.deposit(5)
    assert b.history == []

def test_balance_is_read_only():
    acc = Account("ana", 10)
    with raises(AttributeError):
        acc.balance = 1_000_000

def test_rejects_non_positive_amounts():
    acc = Account("ana", 10)
    with raises(ValueError):
        acc.deposit(0)
    with raises(ValueError):
        acc.withdraw(-5)

def test_rejects_overdraft():
    acc = Account("ana", 10)
    with raises(ValueError):
        acc.withdraw(11)
    assert acc.balance == 10

def test_rejects_negative_opening_balance():
    with raises(ValueError):
        Account("ana", -1)
@@ solution
class Account:
    def __init__(self, owner, balance=0):
        if balance < 0:
            raise ValueError("opening balance can't be negative")
        self.owner = owner
        self._balance = balance
        self.history = []

    @property
    def balance(self):
        return self._balance

    def deposit(self, amount):
        if amount <= 0:
            raise ValueError("amount must be positive")
        self._balance += amount
        self.history.append(("deposit", amount))

    def withdraw(self, amount):
        if amount <= 0:
            raise ValueError("amount must be positive")
        if amount > self._balance:
            raise ValueError("insufficient funds")
        self._balance -= amount
        self.history.append(("withdraw", amount))


acc = Account("ana", 100)
acc.deposit(50)
acc.withdraw(30)
print(acc.balance, acc.history)
@@ hint
Store the real value in `self._balance` and expose it with `@property def balance(self)` and **no setter**. Assigning to a property without a setter raises `AttributeError`.
@@@
title: Shapes with an abstract base class
kind: build
time: 12 min
@@ prompt
Create an abstract `Shape` with an abstract `area()` method, plus two concrete shapes:

- `Rectangle(width, height)`
- `Circle(radius)`: use `math.pi`

Then write `total_area(shapes)`, which works for **any** shape through polymorphism (no `isinstance` checks). `Shape()` itself must not be instantiable.
@@ starter
import math
from abc import ABC, abstractmethod


class Shape:
    pass


def total_area(shapes):
    pass


print(total_area([Rectangle(2, 3), Circle(1)]))   # 9.14159...
@@ tests
import math

def test_rectangle_area():
    assert Rectangle(2, 3).area() == 6

def test_circle_area():
    assert math.isclose(Circle(2).area(), math.pi * 4)

def test_total_area_is_polymorphic():
    assert math.isclose(total_area([Rectangle(2, 3), Circle(1)]), 6 + math.pi)

def test_total_area_of_nothing_is_zero():
    assert total_area([]) == 0

def test_shapes_inherit_from_shape():
    assert isinstance(Rectangle(1, 1), Shape) and isinstance(Circle(1), Shape)

def test_shape_is_abstract():
    with raises(TypeError):
        Shape()

def test_subclass_without_area_is_abstract_too():
    class Blob(Shape):
        pass
    with raises(TypeError):
        Blob()
@@ solution
import math
from abc import ABC, abstractmethod


class Shape(ABC):
    @abstractmethod
    def area(self):
        ...


class Rectangle(Shape):
    def __init__(self, width, height):
        self.width = width
        self.height = height

    def area(self):
        return self.width * self.height


class Circle(Shape):
    def __init__(self, radius):
        self.radius = radius

    def area(self):
        return math.pi * self.radius ** 2


def total_area(shapes):
    return sum(shape.area() for shape in shapes)


print(total_area([Rectangle(2, 3), Circle(1)]))
@@@
title: Vector with dunder methods
kind: build
time: 12 min
@@ prompt
Make `Vector(x, y)` behave like a built-in type:

- `repr(Vector(1, 2))` → `"Vector(1, 2)"`
- `v + w` and `v - w` return new vectors
- `v * 3` scales the vector
- `v == w` compares coordinates, and vectors can go in a `set`
- `abs(v)` returns the length (`math.hypot`)
@@ starter
import math


class Vector:
    def __init__(self, x, y):
        self.x = x
        self.y = y


v = Vector(1, 2)
w = Vector(3, 4)
print(v + w, v * 3, abs(w))   # Vector(4, 6) Vector(3, 6) 5.0
@@ tests
def test_repr():
    assert repr(Vector(1, 2)) == "Vector(1, 2)"

def test_add_and_sub():
    assert Vector(1, 2) + Vector(3, 4) == Vector(4, 6)
    assert Vector(5, 5) - Vector(1, 2) == Vector(4, 3)

def test_scale():
    assert Vector(1, 2) * 3 == Vector(3, 6)

def test_operators_return_new_objects():
    v = Vector(1, 1)
    w = v + Vector(1, 1)
    assert v == Vector(1, 1) and w is not v

def test_abs_is_length():
    assert abs(Vector(3, 4)) == 5.0

def test_hashable_and_equal():
    assert len({Vector(1, 2), Vector(1, 2), Vector(2, 1)}) == 2

def test_comparing_with_other_types_does_not_crash():
    assert (Vector(1, 2) == (1, 2)) is False
@@ solution
import math


class Vector:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def __repr__(self):
        return f"Vector({self.x}, {self.y})"

    def __add__(self, other):
        return Vector(self.x + other.x, self.y + other.y)

    def __sub__(self, other):
        return Vector(self.x - other.x, self.y - other.y)

    def __mul__(self, k):
        return Vector(self.x * k, self.y * k)

    def __eq__(self, other):
        if not isinstance(other, Vector):
            return NotImplemented
        return (self.x, self.y) == (other.x, other.y)

    def __hash__(self):
        return hash((self.x, self.y))

    def __abs__(self):
        return math.hypot(self.x, self.y)


v = Vector(1, 2)
w = Vector(3, 4)
print(v + w, v * 3, abs(w))
@@ hint
Return `NotImplemented` from `__eq__` for non-vectors, and hash the same tuple you compare: `hash((self.x, self.y))`.
@@@
title: Alternative constructor with classmethod
kind: build
time: 8 min
@@ prompt
Robots arrive from a config file as strings like `"R1@3,4"` (id, then `x,y`). Add:

- `Robot.from_string(text)`: a `@classmethod` that returns an instance of `cls` (so subclasses get their own type), with `position` as a tuple of floats.
- `Robot.parse_many(lines)`: returns a dict `{id: robot}` and **skips blank lines**.
@@ starter
class Robot:
    def __init__(self, robot_id, position):
        self.id = robot_id
        self.position = position


class Drone(Robot):
    pass


r = Robot.from_string("R1@3,4")
print(r.id, r.position)   # R1 (3.0, 4.0)
@@ tests
def test_from_string():
    r = Robot.from_string("R1@3,4")
    assert (r.id, r.position) == ("R1", (3.0, 4.0))

def test_from_string_on_subclass_returns_subclass():
    assert type(Drone.from_string("D1@0,0")) is Drone

def test_parse_many_skips_blank_lines():
    robots = Robot.parse_many(["R1@0,0", "", "  ", "R2@1.5,2"])
    assert list(robots) == ["R1", "R2"]
    assert robots["R2"].position == (1.5, 2.0)
@@ solution
class Robot:
    def __init__(self, robot_id, position):
        self.id = robot_id
        self.position = position

    @classmethod
    def from_string(cls, text):
        robot_id, coords = text.strip().split("@")
        x, y = (float(v) for v in coords.split(","))
        return cls(robot_id, (x, y))

    @classmethod
    def parse_many(cls, lines):
        robots = (cls.from_string(line) for line in lines if line.strip())
        return {r.id: r for r in robots}


class Drone(Robot):
    pass


r = Robot.from_string("R1@3,4")
print(r.id, r.position)
@@@
title: Fix the robot fleet
kind: fix
time: 15 min
@@ prompt
This code has **five** OOP bugs. The intended behaviour:

- Each robot has its **own** event log.
- `Drone` has an `id` and `speed` like any robot, and travels twice as fast.
- Two `Fleet()` objects never share robots.
- `fastest()` returns the robot with the **highest** speed, or `None` for an empty fleet.
- Robots are equal when their IDs match, comparing with a non-robot returns `False` (no crash), and robots can be stored in a `set`.

Read it all first, name each bug out loud, then fix them one at a time.
@@ starter
class Robot:
    log = []

    def __init__(self, robot_id, speed):
        self.id = robot_id
        self.speed = speed

    def record(self, event):
        self.log.append(event)

    def travel_time(self, distance):
        return distance / self.speed

    def __eq__(self, other):
        return self.id == other.id


class Drone(Robot):
    def __init__(self, robot_id, speed, altitude):
        self.altitude = altitude

    def travel_time(self, distance):
        return super().travel_time(distance) / 2


class Fleet:
    def __init__(self, robots=[]):
        self.robots = robots

    def add(self, robot):
        self.robots.append(robot)

    def fastest(self):
        return sorted(self.robots, key=lambda r: r.speed)[0]

    def __len__(self):
        return len(self.robots)


fleet = Fleet()
fleet.add(Robot("R1", 1.0))
fleet.add(Drone("D1", 4.0, altitude=20))
print(fleet.fastest().id)
@@ tests
def test_each_robot_has_its_own_log():
    a, b = Robot("A", 1), Robot("B", 1)
    a.record("start")
    assert b.log == [] and a.log == ["start"]

def test_drone_has_id_and_speed():
    d = Drone("D1", 4.0, altitude=20)
    assert (d.id, d.speed, d.altitude) == ("D1", 4.0, 20)

def test_drone_is_twice_as_fast():
    assert Drone("D1", 4.0, 10).travel_time(40) == 5.0

def test_fleets_do_not_share_robots():
    f1, f2 = Fleet(), Fleet()
    f1.add(Robot("R1", 1))
    assert len(f2) == 0

def test_fastest_returns_highest_speed():
    f = Fleet()
    for r in [Robot("slow", 1), Robot("fast", 9), Robot("mid", 4)]:
        f.add(r)
    assert f.fastest().id == "fast"

def test_fastest_of_empty_fleet_is_none():
    assert Fleet().fastest() is None

def test_equality_by_id_and_no_crash_on_other_types():
    assert Robot("R1", 1) == Robot("R1", 5)
    assert (Robot("R1", 1) == "R1") is False

def test_robots_are_hashable():
    assert len({Robot("R1", 1), Robot("R1", 2), Robot("R2", 1)}) == 2
@@ solution
class Robot:
    def __init__(self, robot_id, speed):
        self.id = robot_id
        self.speed = speed
        self.log = []                         # per-instance, not class-level

    def record(self, event):
        self.log.append(event)

    def travel_time(self, distance):
        return distance / self.speed

    def __eq__(self, other):
        if not isinstance(other, Robot):
            return NotImplemented
        return self.id == other.id

    def __hash__(self):
        return hash(self.id)


class Drone(Robot):
    def __init__(self, robot_id, speed, altitude):
        super().__init__(robot_id, speed)     # set id/speed/log
        self.altitude = altitude

    def travel_time(self, distance):
        return super().travel_time(distance) / 2


class Fleet:
    def __init__(self, robots=None):
        self.robots = list(robots) if robots else []

    def add(self, robot):
        self.robots.append(robot)

    def fastest(self):
        return max(self.robots, key=lambda r: r.speed, default=None)

    def __len__(self):
        return len(self.robots)


fleet = Fleet()
fleet.add(Robot("R1", 1.0))
fleet.add(Drone("D1", 4.0, altitude=20))
print(fleet.fastest().id)
@@ notes
The five bugs: class-level `log`, missing `super().__init__`, mutable default `robots=[]`, `sorted(...)[0]` picks the **slowest** (and crashes on empty), and `__eq__` without `NotImplemented`/`__hash__`.
```
