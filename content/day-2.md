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
title: Robot battery
kind: build
time: 8 min
@@ prompt
Build a `Robot` whose battery can be read but not set directly:

- `battery`: a read-only property, starting at `100`.
- `use(amount)`: lowers the battery. If there isn't enough charge, prints `"not enough charge"`.
- `charge()`: sets the battery back to `100`.
@@ starter
class Robot:
    def __init__(self):
        pass

    def use(self, amount):
        pass

    def charge(self):
        pass


robot = Robot()
robot.use(30)
print(robot.battery)   # 70
@@ tests
def test_starts_full():
    assert Robot().battery == 100

def test_use_lowers_battery():
    r = Robot()
    r.use(30)
    assert r.battery == 70

def test_use_too_much_leaves_battery_unchanged():
    r = Robot()
    r.use(150)
    assert r.battery == 100

def test_charge_refills():
    r = Robot()
    r.use(60)
    r.charge()
    assert r.battery == 100

def test_battery_is_read_only():
    with raises(AttributeError):
        Robot().battery = 5

def test_robots_are_independent():
    a, b = Robot(), Robot()
    a.use(40)
    assert b.battery == 100
@@ solution
class Robot:
    def __init__(self):
        self._battery = 100

    @property
    def battery(self):
        return self._battery

    def use(self, amount):
        if amount > self._battery:
            print("not enough charge")
            return
        self._battery -= amount

    def charge(self):
        self._battery = 100


robot = Robot()
robot.use(30)
print(robot.battery)
@@ hint
Store the value in `self._battery` and expose it with `@property` and **no setter**. Assigning to a property without a setter raises `AttributeError`.
@@@
title: Drone subclass
kind: build
time: 8 min
@@ prompt
`Robot` is given. Write a `Drone` subclass:

- `Drone(robot_id, altitude)` keeps the robot's `id` and adds `altitude`.
- `start()` returns the robot's message plus the altitude.

`Drone("D1", 30).start()` → `"D1 started at 30m"`.
@@ starter
class Robot:
    def __init__(self, robot_id):
        self.id = robot_id

    def start(self):
        return f"{self.id} started"


class Drone(Robot):
    pass


drone = Drone("D1", 30)
print(drone.start())   # D1 started at 30m
@@ tests
def test_drone_keeps_id_and_adds_altitude():
    d = Drone("D1", 30)
    assert (d.id, d.altitude) == ("D1", 30)

def test_start_extends_parent_message():
    assert Drone("D1", 30).start() == "D1 started at 30m"

def test_drone_is_a_robot():
    assert isinstance(Drone("D1", 30), Robot)

def test_robot_is_unchanged():
    assert Robot("R1").start() == "R1 started"
@@ solution
class Robot:
    def __init__(self, robot_id):
        self.id = robot_id

    def start(self):
        return f"{self.id} started"


class Drone(Robot):
    def __init__(self, robot_id, altitude):
        super().__init__(robot_id)
        self.altitude = altitude

    def start(self):
        return f"{super().start()} at {self.altitude}m"


drone = Drone("D1", 30)
print(drone.start())
@@ hint
Call `super().__init__(robot_id)` before setting `altitude`, and reuse the parent's message with `super().start()`.
@@ followup
<details><summary>Instead of completely overriding the parent's <code>start()</code>, is there a better way?</summary>

Yes. Reuse the parent's message with `super().start()` and only add the altitude:

~~~python
def start(self):
    return f"{super().start()} at {self.altitude}m"
~~~

Now the message is written in one place. If `Robot.start()` changes, `Drone` gets the new message automatically.
</details>
@@@
title: Robot types
kind: build
time: 12 min
@@ prompt
Make `Robot` abstract with an abstract `speed()` method. Add `Forklift` (speed `1.5`) and `Drone` (speed `5.0`).

Then write `fastest(robots)`: return the fastest robot, or `None` for an empty list, **without checking types**.
@@ starter
from abc import ABC, abstractmethod


class Robot:
    def __init__(self, robot_id):
        self.id = robot_id


def fastest(robots):
    pass


robots = [Forklift("F1"), Drone("D1")]
print(fastest(robots).id)   # D1
@@ tests
def test_speeds():
    assert Forklift("F1").speed() == 1.5
    assert Drone("D1").speed() == 5.0

def test_fastest_works_for_any_robot():
    assert fastest([Forklift("F1"), Drone("D1"), Forklift("F2")]).id == "D1"

def test_fastest_of_empty_list_is_none():
    assert fastest([]) is None

def test_robot_is_abstract():
    with raises(TypeError):
        Robot("R1")

def test_subclass_without_speed_is_abstract_too():
    class Boat(Robot):
        pass
    with raises(TypeError):
        Boat("B1")
@@ solution
from abc import ABC, abstractmethod


class Robot(ABC):
    def __init__(self, robot_id):
        self.id = robot_id

    @abstractmethod
    def speed(self):
        pass


class Forklift(Robot):
    def speed(self):
        return 1.5


class Drone(Robot):
    def speed(self):
        return 5.0


def fastest(robots):
    best = None
    for robot in robots:
        if best is None or robot.speed() > best.speed():
            best = robot
    return best


robots = [Forklift("F1"), Drone("D1")]
print(fastest(robots).id)
@@ hint
`Robot(ABC)` with `@abstractmethod` on `speed()`. In `fastest`, just call `robot.speed()` on each robot and keep the best one.
@@@
title: Robot with a battery
kind: build
time: 10 min
@@ prompt
Build a `Battery` and a `Robot` that **has** one:

- `Battery`: `level` starts at `100`; `drain(amount)` lowers it.
- `Robot(robot_id, battery=None)`: uses the given battery, or a new one.
- `drive(meters)`: drains `meters * 0.5` from the robot's battery.

Each robot must get its **own** battery.
@@ starter
class Battery:
    pass


class Robot:
    pass


robot = Robot("R1")
robot.drive(40)
print(robot.battery.level)   # 80.0
@@ tests
def test_new_battery_is_full():
    assert Battery().level == 100

def test_drive_drains_battery():
    r = Robot("R1")
    r.drive(40)
    assert r.battery.level == 80

def test_each_robot_has_its_own_battery():
    a, b = Robot("A"), Robot("B")
    a.drive(40)
    assert b.battery.level == 100

def test_uses_the_given_battery():
    battery = Battery()
    r = Robot("R1", battery)
    r.drive(10)
    assert r.battery is battery and battery.level == 95
@@ solution
class Battery:
    def __init__(self):
        self.level = 100

    def drain(self, amount):
        self.level -= amount


class Robot:
    def __init__(self, robot_id, battery=None):
        self.id = robot_id
        self.battery = battery if battery is not None else Battery()

    def drive(self, meters):
        self.battery.drain(meters * 0.5)


robot = Robot("R1")
robot.drive(40)
print(robot.battery.level)
@@ hint
Don't write `battery=Battery()` as the default: it's created once and shared by every robot. Default to `None` and create the battery inside `__init__`.
@@@
title: Printable tasks
kind: build
time: 6 min
@@ prompt
Make `Task` print and compare nicely:

- `repr(Task("T1", 5))` → `"Task('T1', 5)"`
- Two tasks are equal when their IDs match.
@@ starter
class Task:
    def __init__(self, task_id, priority):
        self.id = task_id
        self.priority = priority


tasks = [Task("T1", 5), Task("T2", 1)]
print(tasks)                    # [Task('T1', 5), Task('T2', 1)]
print(Task("T1", 9) in tasks)   # True
@@ tests
def test_repr():
    assert repr(Task("T1", 5)) == "Task('T1', 5)"

def test_equal_when_ids_match():
    assert Task("T1", 5) == Task("T1", 9)

def test_not_equal_when_ids_differ():
    assert Task("T1", 5) != Task("T2", 5)

def test_in_uses_equality():
    assert Task("T1", 9) in [Task("T1", 5)]

def test_remove_by_id():
    tasks = [Task("T1", 5), Task("T2", 1)]
    tasks.remove(Task("T2", 0))
    assert tasks == [Task("T1", 5)]
@@ solution
class Task:
    def __init__(self, task_id, priority):
        self.id = task_id
        self.priority = priority

    def __repr__(self):
        return f"Task({self.id!r}, {self.priority})"

    def __eq__(self, other):
        return self.id == other.id


tasks = [Task("T1", 5), Task("T2", 1)]
print(tasks)
print(Task("T1", 9) in tasks)
@@ hint
`{self.id!r}` adds the quotes around the ID. `in` and `list.remove()` both use `__eq__`.
@@@
title: Robots from data
kind: build
time: 8 min
@@ prompt
Robots arrive as dicts like `{"id": "R1", "battery": 80}`. Add to `Robot`:

- `is_valid_id(robot_id)`: a `@staticmethod`. Valid IDs start with `"R"`.
- `from_dict(data)`: a `@classmethod` that builds a robot. Raise `ValueError` for an invalid ID.
@@ starter
class Robot:
    def __init__(self, robot_id, battery):
        self.id = robot_id
        self.battery = battery


robot = Robot.from_dict({"id": "R1", "battery": 80})
print(robot.id, robot.battery)   # R1 80
print(Robot.is_valid_id("X9"))   # False
@@ tests
def test_from_dict_builds_a_robot():
    r = Robot.from_dict({"id": "R1", "battery": 80})
    assert (r.id, r.battery) == ("R1", 80)

def test_is_valid_id():
    assert Robot.is_valid_id("R2") is True
    assert Robot.is_valid_id("X9") is False

def test_from_dict_rejects_invalid_id():
    with raises(ValueError):
        Robot.from_dict({"id": "X9", "battery": 50})
@@ solution
class Robot:
    def __init__(self, robot_id, battery):
        self.id = robot_id
        self.battery = battery

    @staticmethod
    def is_valid_id(robot_id):
        return robot_id.startswith("R")

    @classmethod
    def from_dict(cls, data):
        if not cls.is_valid_id(data["id"]):
            raise ValueError(f"invalid id: {data['id']}")
        return cls(data["id"], data["battery"])


robot = Robot.from_dict({"id": "R1", "battery": 80})
print(robot.id, robot.battery)
print(Robot.is_valid_id("X9"))
@@ hint
Inside `from_dict`, check the ID with `cls.is_valid_id(...)` first, then `return cls(...)`.
@@@
title: Fix the robot fleet
kind: fix
time: 15 min
@@ prompt
This code has **four** OOP bugs. The intended behaviour:

- Setting `robot.battery` stores the new value.
- A `Drone` has an `id` like any robot.
- Two `Fleet()` objects never share robots.
- `fastest()` returns the robot with the highest `speed()`.

Read it all first, name each bug out loud, then fix them one at a time.
@@ starter
class Robot:
    def __init__(self, robot_id):
        self.id = robot_id
        self._battery = 100

    @property
    def battery(self):
        return self._battery

    @battery.setter
    def battery(self, value):
        self.battery = value

    def speed(self):
        return 1.0


class Drone(Robot):
    def __init__(self, robot_id, altitude):
        self.altitude = altitude

    def speed(self):
        return 5.0


class Boat(Robot):
    def sped(self):
        return 3.0


class Fleet:
    def __init__(self, robots=[]):
        self.robots = robots

    def add(self, robot):
        self.robots.append(robot)

    def fastest(self):
        return max(self.robots, key=lambda r: r.speed())


fleet = Fleet()
fleet.add(Robot("R1"))
fleet.add(Boat("B1"))
print(fleet.fastest().id)   # B1
@@ tests
def test_battery_setter_stores_value():
    r = Robot("R1")
    r.battery = 50
    assert r.battery == 50

def test_drone_has_id():
    d = Drone("D1", 30)
    assert (d.id, d.altitude) == ("D1", 30)

def test_fleets_do_not_share_robots():
    f1, f2 = Fleet(), Fleet()
    f1.add(Robot("R1"))
    assert f2.robots == []

def test_boat_speed():
    assert Boat("B1").speed() == 3.0

def test_fastest_uses_each_robots_speed():
    f = Fleet()
    f.add(Robot("R1"))
    f.add(Boat("B1"))
    assert f.fastest().id == "B1"
@@ solution
class Robot:
    def __init__(self, robot_id):
        self.id = robot_id
        self._battery = 100

    @property
    def battery(self):
        return self._battery

    @battery.setter
    def battery(self, value):
        self._battery = value

    def speed(self):
        return 1.0


class Drone(Robot):
    def __init__(self, robot_id, altitude):
        super().__init__(robot_id)
        self.altitude = altitude

    def speed(self):
        return 5.0


class Boat(Robot):
    def speed(self):
        return 3.0


class Fleet:
    def __init__(self, robots=None):
        self.robots = robots if robots is not None else []

    def add(self, robot):
        self.robots.append(robot)

    def fastest(self):
        return max(self.robots, key=lambda r: r.speed())


fleet = Fleet()
fleet.add(Robot("R1"))
fleet.add(Boat("B1"))
print(fleet.fastest().id)
@@ notes
The four bugs: the setter writes `self.battery` instead of `self._battery` (`RecursionError`); `Drone` never calls `super().__init__()`, so it has no `id`; `robots=[]` is one list shared by every fleet; and `Boat` misspells `speed`, so it silently uses `Robot`'s `1.0`.
```
