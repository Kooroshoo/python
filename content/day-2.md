# Object-oriented programming

Most practical interviews (take-homes, pairing, code review) are built from a handful of classes. You don't need deep OOP theory. You need to write clean classes quickly, know when to inherit and when to compose, and avoid the classic traps.

## Today at a glance

| Concept | One-line meaning | What interviewers check |
|---|---|---|
| Class / instance / `self` | Blueprint vs object, `self` is "this object" | You can model a domain in 2 minutes |
| Instance vs class attributes | Per-object vs shared by all objects | The shared-list bug |
| `@property` | Computed or read-only attribute | Encapsulation, validation |
| `@classmethod` / `@staticmethod` | Alternative constructors / helper functions | Knowing which to use |
| Inheritance + `super()` | "is-a" reuse | Calling the parent `__init__` |
| ABCs | Enforce an interface | `@abstractmethod` |
| Polymorphism / duck typing | Same call, different behaviour | Removing `if type == ...` chains |
| Composition | "has-a" reuse | Preferring it over deep inheritance |
| Dunder methods | `__repr__`, `__eq__`, `__lt__`, `__len__` | Making objects print, compare, sort |

**Skip for now:** metaclasses, `__slots__`, multiple inheritance and MRO details, descriptors.

## Classes and objects

### Class, instance and self

A **class** is a blueprint; an **instance** is one object built from it. `__init__` sets up a new instance, and `self` is the instance the method was called on.

```python
class Robot:
    def __init__(self, robot_id, position=(0, 0)):
        self.id = robot_id            # instance attribute
        self.position = position

    def move_to(self, position):
        self.position = position

r1 = Robot("R1")
r2 = Robot("R2", (5, 5))
r1.move_to((2, 3))
print(r1.id, r1.position)   # R1 (2, 3)
print(r2.id, r2.position)   # R2 (5, 5)
```

### Instance vs class attributes

Attributes set on `self` belong to one object. Attributes defined in the class body are **shared by every instance**. That's fine for constants and a classic bug for mutable values.

```python
class Robot:
    MAX_SPEED = 2.0         # fine: shared constant
    log = []                # bug: one list shared by all robots

    def __init__(self, robot_id):
        self.id = robot_id
        self.history = []   # correct: each robot has its own list

a, b = Robot("A"), Robot("B")
a.log.append("A started")
a.history.append("A started")
print(b.log)        # ['A started'], b sees a's event!
print(b.history)    # []
```

### @property and encapsulation

Encapsulation means an object protects its own rules. A leading underscore (`_battery`) says "internal, don't touch". `@property` exposes a value like an attribute, and a setter can validate changes.

```python
class Robot:
    def __init__(self, battery=100):
        self._battery = battery

    @property
    def battery(self):
        return self._battery

    @battery.setter
    def battery(self, value):
        if not 0 <= value <= 100:
            raise ValueError("battery must be between 0 and 100")
        self._battery = value

    @property
    def needs_charge(self):         # computed, read-only
        return self._battery < 20

r = Robot()
r.battery = 15
print(r.battery, r.needs_charge)    # 15 True
try:
    r.battery = 150
except ValueError as e:
    print("ValueError:", e)
```

### classmethod and staticmethod

- A `@classmethod` receives the class (`cls`). Use it for **alternative constructors** like `from_dict` or `from_string`.
- A `@staticmethod` receives nothing special. It's a plain helper that lives in the class for organisation.

```python
import math

class Robot:
    def __init__(self, robot_id, position):
        self.id = robot_id
        self.position = position

    @classmethod
    def from_string(cls, text):          # "R1@3,4"
        robot_id, coords = text.split("@")
        x, y = map(float, coords.split(","))
        return cls(robot_id, (x, y))

    @staticmethod
    def distance(a, b):
        return math.dist(a, b)

r = Robot.from_string("R1@3,4")
print(r.id, r.position)                      # R1 (3.0, 4.0)
print(Robot.distance((0, 0), r.position))    # 5.0
```

## Inheritance and polymorphism

### Inheritance and super()

A child class reuses and extends its parent. If the child defines `__init__`, it **must call `super().__init__(...)`**, or the parent's attributes are never set.

```python
class Robot:
    def __init__(self, robot_id, speed):
        self.id = robot_id
        self.speed = speed

    def travel_time(self, distance):
        return distance / self.speed

class Drone(Robot):
    def __init__(self, robot_id, speed, altitude):
        super().__init__(robot_id, speed)    # don't forget this
        self.altitude = altitude

    def travel_time(self, distance):         # override
        return super().travel_time(distance) * 0.8

d = Drone("D1", 5.0, altitude=30)
print(d.id, d.altitude, d.travel_time(100))   # D1 30 16.0
print(isinstance(d, Robot))                   # True
```

### Abstract base classes

An abstract base class (ABC) defines an interface that subclasses **must** implement. You can't instantiate a class that still has abstract methods.

```python
from abc import ABC, abstractmethod

class Robot(ABC):
    @abstractmethod
    def speed(self):
        ...

class Forklift(Robot):
    def speed(self):
        return 1.5

print(Forklift().speed())
try:
    Robot()
except TypeError as e:
    print("TypeError:", e)
```

### Polymorphism and duck typing

Polymorphism: different classes respond to the **same method call** in their own way. In Python you don't even need a shared parent. If it has `.speed()`, it works ("duck typing"). This is what lets you delete `if robot_type == "drone": ... elif ...` chains.

```python
class Forklift:
    def speed(self):
        return 1.5

class Drone:
    def speed(self):
        return 5.0

def travel_time(robot, distance):
    return distance / robot.speed()     # no type checks needed

for robot in [Forklift(), Drone()]:
    print(type(robot).__name__, travel_time(robot, 30))
```

### Composition over inheritance

Inheritance means "is-a" (a `Drone` **is a** `Robot`). Composition means "has-a" (a `Robot` **has a** `Battery`). Prefer composition when you're just reusing behaviour. It's flatter, easier to test, and parts can be swapped.

```python
class Battery:
    def __init__(self, level=100.0):
        self.level = level

    def drain(self, amount):
        if amount > self.level:
            raise ValueError("not enough charge")
        self.level -= amount

class Robot:
    def __init__(self, robot_id, battery=None):
        self.id = robot_id
        self.battery = battery or Battery()   # has-a, and injectable for tests

    def drive(self, meters):
        self.battery.drain(meters * 0.5)

r = Robot("R1")
r.drive(40)
print(r.battery.level)   # 80.0
```

## Dunder methods

### Make objects print, compare and sort

"Dunder" (double underscore) methods hook your class into Python syntax. The four you'll use most:

| Method | Enables |
|---|---|
| `__repr__` | Readable `print(obj)` and debugger output |
| `__eq__` (+ `__hash__`) | `a == b`, and use in sets / as dict keys |
| `__lt__` | `sorted(objs)`, `min`, `max` |
| `__len__`, `__iter__`, `__contains__` | `len(x)`, `for item in x`, `item in x` |

```python
class Task:
    def __init__(self, task_id, priority):
        self.id = task_id
        self.priority = priority

    def __repr__(self):
        return f"Task({self.id!r}, {self.priority})"

    def __eq__(self, other):
        if not isinstance(other, Task):
            return NotImplemented          # let Python handle other types
        return self.id == other.id

    def __hash__(self):                    # defining __eq__ removes the default hash
        return hash(self.id)

    def __lt__(self, other):
        return self.priority < other.priority

tasks = [Task("T1", 5), Task("T2", 1), Task("T3", 9)]
print(sorted(tasks))                    # uses __lt__
print(Task("T1", 0) == Task("T1", 99))  # True, same id
print(len({Task("T1", 1), Task("T1", 2)}))   # 1, hashed by id
print(Task("T1", 1) == "T1")            # False, no crash
```

`@dataclass` can generate most of this for you: `@dataclass(order=True)` adds comparisons and `@dataclass(frozen=True)` makes instances immutable and hashable.

```python
from dataclasses import dataclass

@dataclass(frozen=True, order=True)
class Point:
    x: float
    y: float

print(sorted([Point(2, 1), Point(1, 5)]))
print({Point(0, 0), Point(0, 0)})        # hashable, so duplicates collapse
```

## Exercises

```quiz
? What is printed?
~~~
class Robot:
    tasks = []
    def add(self, t):
        self.tasks.append(t)

a, b = Robot(), Robot()
a.add("T1")
print(b.tasks)
~~~
- `[]`
* `['T1']`
- `AttributeError`
- `None`
> `tasks` is a class attribute: one list shared by every instance. Create it in `__init__` as `self.tasks = []`.

? A `Drone(Robot)` defines its own `__init__` but forgets `super().__init__(...)`. What happens?
- Python calls the parent `__init__` automatically
* Attributes set in `Robot.__init__` (like `self.id`) are missing, so using them raises `AttributeError`
- It raises `TypeError` when the class is defined
- Nothing; inheritance copies the attributes anyway
> Python only runs the child's `__init__`. The parent's only runs if you call it.

? Which decorator fits an alternative constructor like `Robot.from_dict(data)`?
- `@staticmethod`
* `@classmethod`
- `@property`
- `@abstractmethod`
> A classmethod receives `cls`, so it works for subclasses too: `return cls(...)`.

? You define `__eq__` on a class but not `__hash__`. What happens to `{obj}`?
- It works as before
- Python uses `id()` for hashing
* `TypeError: unhashable type`, because defining `__eq__` sets `__hash__` to `None`
- It silently deduplicates by `__eq__`
> Equal objects must have equal hashes, so Python removes the default hash. Add `__hash__` based on the same fields.

? What should `__eq__` return when `other` is a different, unrelated type?
- `False`, after raising a warning
- It should raise `TypeError`
* `NotImplemented`
- `None`
> `NotImplemented` lets Python try the reverse comparison and then fall back to `False`. Accessing `other.id` blindly would crash.

? "A `Robot` has a `Battery`." Which design does this describe?
- Inheritance
* Composition
- Polymorphism
- Abstraction
> "Has-a" is composition: the robot holds a battery object. "Is-a" would be inheritance.

? Why use an abstract base class with `@abstractmethod`?
- To make methods run faster
- To allow multiple inheritance
* To force subclasses to implement required methods; the base class can't be instantiated
- To make attributes private
> Instantiating a class with unimplemented abstract methods raises `TypeError`.

? What does `@property` give you?
* Attribute-style access (`r.battery`) backed by a method, optionally with a validating setter
- A private attribute that can't be accessed from outside
- A class-level constant
- Automatic type checking
> Python has no true privacy. `@property` is about a clean interface and validation.
```

```exercise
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
```

```exercise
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
```

```exercise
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
```

```exercise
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
```

```exercise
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

## Recap

- Mutable state goes in `__init__` on `self`, never in the class body or a default argument.
- A child `__init__` must call `super().__init__(...)`.
- `@property` for read-only or validated attributes; `@classmethod` for alternative constructors.
- Prefer polymorphism over `if type == ...`, and composition over deep inheritance.
- `__eq__` should return `NotImplemented` for foreign types and come with a matching `__hash__`.
