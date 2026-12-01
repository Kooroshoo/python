# Design patterns

Interviewers rarely name a pattern. They ask how you'd make code extensible or testable. Learn the problem each pattern solves.

## Overview

| Pattern | Use for | Syntax |
|---|---|---|
| Strategy | Swap behaviour without `if/elif` | `travel_time(10, Fly())` |
| Factory | One place creates objects | `factory.create("drone")` |
| Dependency injection | Pass dependencies in | `TaskService(Database())` |
| Decorator | Add behaviour around a function | `@log` |
| Observer | Notify subscribers | `manager.subscribe(Email())` |
| Adapter | Make an interface fit | `RobotAdapter(VendorRobot())` |
| Singleton | One shared instance | `__new__` returns `_instance` |

**Not needed:** Command, Facade, Builder and the full State pattern.

## Core patterns

### Strategy: swap behaviour without if/elif

Strategy passes the behaviour in, instead of choosing it with `if/elif`.

#### Without Strategy

```python
def travel_time(distance, mode):
    if mode == "walk":
        return distance / 1
    elif mode == "fly":
        return distance / 5

print(travel_time(10, "fly"))   # 2.0
```

#### With Strategy

```python
class Walk:
    def time(self, distance):
        return distance / 1

class Fly:
    def time(self, distance):
        return distance / 5

def travel_time(distance, mode):
    return mode.time(distance)

print(travel_time(10, Fly()))   # 2.0
```

A new mode is a new class. `travel_time()` never changes.

In Python, you can also pass plain functions instead of classes.

---

### Factory: one place creates objects

A factory creates objects in one place, so the rest of the code doesn't need to know which class to use.

#### Without a factory

```python
class Forklift:
    def speed(self):
        return 1.5

class Drone:
    def speed(self):
        return 5.0

kind = "drone"

if kind == "forklift":
    robot = Forklift()
elif kind == "drone":
    robot = Drone()

print(robot.speed())   # 5.0
```

This `if/elif` gets copied everywhere a robot is created.

#### With a factory

```python
class Forklift:
    def speed(self):
        return 1.5

class Drone:
    def speed(self):
        return 5.0

class RobotFactory:
    def __init__(self):
        self.robots = {"forklift": Forklift, "drone": Drone}

    def create(self, kind):
        return self.robots[kind]()

factory = RobotFactory()
print(factory.create("drone").speed())   # 5.0
```

A new robot type is one new dict entry.

You can also write a factory as a plain function instead of a class.

---

### Dependency injection: pass dependencies in

Dependency injection passes in what a function or class needs, instead of creating it inside.

#### Without injection

```python
class Database:
    def save(self, task):
        print("saved:", task)

class TaskService:
    def __init__(self):
        self.db = Database()   # created inside: always this database

    def add(self, task):
        self.db.save(task)

TaskService().add("T1")   # saved: T1
```

#### With injection

```python
class Database:
    def save(self, task):
        print("saved:", task)

class TaskService:
    def __init__(self, db):
        self.db = db

    def add(self, task):
        self.db.save(task)

TaskService(Database()).add("T1")   # saved: T1
```

`TaskService` uses whatever database you pass in, so you can easily swap it, for example for a fake one in tests.

---

### Decorator: add behaviour around a function

A decorator wraps a function to add behaviour, like logging, without changing the function.

#### Without a decorator

```python
def move():
    print("log: move")
    return "moved"

def charge():
    print("log: charge")
    return "charged"

print(move())   # log: move, then moved
```

#### With a decorator

```python
import functools

def log(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        print("log:", func.__name__)
        return func(*args, **kwargs)
    return wrapper

@log
def move():
    return "moved"

print(move())   # log: move, then moved
```

`@log` is short for `move = log(move)`. `functools.wraps` keeps the original name, so `move.__name__` is still `"move"`.

---

### Observer: notify subscribers

Observers subscribe to an object, and it notifies each one through the same method when something happens.

#### Without observers

```python
def send_email(task):
    print("email:", task)

def update_dashboard(task):
    print("dashboard:", task)

class TaskManager:
    def complete(self, task):
        send_email(task)
        update_dashboard(task)   # every new observer means editing this

TaskManager().complete("T1")   # email: T1, then dashboard: T1
```

#### With observers

```python
class Email:
    def update(self, task):
        print("email:", task)

class Dashboard:
    def update(self, task):
        print("dashboard:", task)

class TaskManager:
    def __init__(self):
        self.observers = []

    def subscribe(self, observer):
        self.observers.append(observer)

    def complete(self, task):
        for observer in self.observers:
            observer.update(task)

manager = TaskManager()
manager.subscribe(Email())
manager.subscribe(Dashboard())
manager.complete("T1")   # email: T1, then dashboard: T1
```

A new observer is one `subscribe()` call. `TaskManager` never changes.

In Python, you can also subscribe plain functions and call them directly.

---

### Adapter: make an interface fit

An adapter wraps a class so its methods match the ones your code calls.

#### Without an adapter

```python
class VendorRobot:
    def drive(self):
        return "moving"

robot = VendorRobot()
# robot.move()   # AttributeError: your code calls move(), but it only has drive()
```

#### With an adapter

```python
class VendorRobot:
    def drive(self):
        return "moving"

class RobotAdapter:
    def __init__(self, robot):
        self.robot = robot

    def move(self):
        return self.robot.drive()

robot = RobotAdapter(VendorRobot())
print(robot.move())   # moving
```

Your code keeps calling `move()`. The adapter passes it on to `drive()`.

---

### Singleton: one shared instance

A singleton makes sure only one instance of a class exists.

#### Without a singleton

```python
class Config:
    pass

a = Config()
b = Config()
print(a is b)   # False: two separate configs
```

#### With a singleton

```python
class Config:
    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

a = Config()
b = Config()
print(a is b)   # True: always the same object
```

`__new__` creates the object. Here it creates one the first time, then always returns that same one.

An easier way in Python: create `config = Config()` once in `config.py`, and import it wherever you need it.

## Exercises

```quiz
? How would you make `travel_time()` easy to extend with new modes?
~~~
def travel_time(distance, mode):
    if mode == "walk":
        return distance / 1
    elif mode == "fly":
        return distance / 5
~~~
- I'd replace the `if/elif` with a `match` statement
- I'd use the Factory pattern to create each mode by name
* I'd use the Strategy pattern: give each mode its own class or function, and pass it in
- I'd use the Singleton pattern so there's one shared travel calculator
> Strategy: a new mode is a new class or function, and `travel_time()` never changes. A `match` statement still has to be edited for every new mode, and a Factory only creates objects; it doesn't choose the behaviour.

? What happens when this code runs?
~~~
def fly(distance):
    return distance / 5

def travel_time(distance, mode):
    return mode(distance)

print(travel_time(10, fly()))
~~~
- It prints `2.0`
- It prints `None`
* It fails: `fly()` is called with no distance
- It fails: `travel_time()` gets too many arguments
> `fly()` calls the function straight away, with no distance. Pass the function itself: `travel_time(10, fly)`.

? What is the difference between Factory and Strategy?
* Factory chooses which object to create; Strategy chooses which behaviour to run
- Factory uses classes; Strategy uses functions
- Strategy needs inheritance; Factory doesn't
- They're the same pattern with different names
> They're often combined: a factory turns a config string like `"nearest"` into a strategy.

? What does this code print?
~~~
class Drone:
    pass

ROBOTS = {"drone": Drone()}

def create_robot(kind):
    return ROBOTS[kind]

a = create_robot("drone")
b = create_robot("drone")
print(a is b)
~~~
* `True`
- `False`
- `KeyError`
- `TypeError`
> The dict stores one `Drone` object, so every call returns the same robot. Store the class (`Drone`) and call it: `ROBOTS[kind]()`.

? How would you make `TaskService` easy to test without a real database?
~~~
class TaskService:
    def __init__(self):
        self.db = Database()

    def add(self, task):
        self.db.save(task)
~~~
- I'd use the Singleton pattern so there's only one `Database`
- I'd use the Factory pattern to create the `Database` inside `TaskService`
* I'd use dependency injection: pass the database into `__init__`, so tests can pass a fake
- I'd use a decorator to log every call to `save()`
> With `TaskService(db)`, production passes the real database and tests pass a fake. A singleton or a factory still creates the real database inside.

? With this decorator, `move()` returns `None` instead of `"moved"`. Why?
~~~
def log(func):
    def wrapper(*args, **kwargs):
        print("log")
        func(*args, **kwargs)
    return wrapper

@log
def move():
    return "moved"
~~~
- `print("log")` replaces the return value
* `move` is now `wrapper`, and `wrapper` never returns `func`'s result
- Decorators always return `None`
- `*args, **kwargs` drops the return value
> Calling `move()` runs `wrapper()`. Write `return func(*args, **kwargs)` to pass the result back.

? Which line is equivalent to placing `@log` above `def move():`?
- `log = move(log)`
* `move = log(move)`
- `move = log()`
- `log(move())`
> The decorator receives the function and returns a replacement for it.

? Email, the dashboard and metrics must react when a task completes, and you'll add more later. How would you design `TaskManager`?
- I'd call each one directly in `complete()`
* I'd use the Observer pattern: each one subscribes, and `complete()` notifies all of them
- I'd use the Strategy pattern and pass one of them in
- I'd use a Singleton so they share one `TaskManager`
> With Observer, a new listener is one `subscribe()` call, and `TaskManager` never changes. Calling each one directly means editing `complete()` every time.

? `TaskManager` stores functions and calls each one with the task. What happens when this code runs?
~~~
def email(task):
    print("email:", task)

manager.subscribe(email("T1"))
manager.complete("T2")
~~~
- `email: T2` is printed
* `email: T1` is printed, then `TypeError`
- Nothing is printed
- `email: T1`, then `email: T2`
> `email("T1")` runs straight away and returns `None`, so `None` is subscribed. Pass the function itself: `subscribe(email)`.

? Your code calls `notifier.send(message)`, but a new SMS library only provides `sms(number, text)`. Which pattern fits best?
- Strategy
- Factory
* Adapter
- Decorator
> An adapter wraps the library and translates `send()` into `sms()`, so your code doesn't change.

? `Config` is a singleton implemented with `__new__`. What does this code print?
~~~
a = Config()
b = Config()
a.debug = True
print(b.debug)
~~~
* `True`
- `False`
- `AttributeError`
- `None`
> `a` and `b` are the same object, so a change through one is visible through the other.
```

```drill
@@ title Code exercises
title: Dispatch strategy
kind: build
time: 10 min
@@ prompt
Robots are dicts like `{"id": "R1", "pos": (0, 0), "battery": 80}`. Write two strategies and a function that uses them:

- `nearest(robots, pos)`: the robot closest to `pos` (use `math.dist`).
- `most_battery(robots, pos)`: the robot with the most battery.
- `assign(robots, pos, strategy)`: the chosen robot's `id`, or `None` if there are no robots.
@@ starter
import math


def nearest(robots, pos):
    pass


def most_battery(robots, pos):
    pass


def assign(robots, pos, strategy):
    pass


robots = [{"id": "R1", "pos": (0, 0), "battery": 30},
          {"id": "R2", "pos": (9, 9), "battery": 95}]

print(assign(robots, (1, 1), nearest))        # R1
print(assign(robots, (1, 1), most_battery))   # R2
@@ tests
ROBOTS = [{"id": "R1", "pos": (0, 0), "battery": 30},
          {"id": "R2", "pos": (9, 9), "battery": 95}]

def test_nearest():
    assert assign(ROBOTS, (1, 1), nearest) == "R1"

def test_most_battery():
    assert assign(ROBOTS, (1, 1), most_battery) == "R2"

def test_no_robots_returns_none():
    assert assign([], (0, 0), nearest) is None

def test_any_strategy_plugs_in():
    def first(robots, pos):
        return robots[0]
    assert assign(ROBOTS, (9, 9), first) == "R1"
@@ solution
import math


def nearest(robots, pos):
    return min(robots, key=lambda r: math.dist(r["pos"], pos))


def most_battery(robots, pos):
    return max(robots, key=lambda r: r["battery"])


def assign(robots, pos, strategy):
    if not robots:
        return None
    return strategy(robots, pos)["id"]


robots = [{"id": "R1", "pos": (0, 0), "battery": 30},
          {"id": "R2", "pos": (9, 9), "battery": 95}]

print(assign(robots, (1, 1), nearest))
print(assign(robots, (1, 1), most_battery))
@@ hint
`min(robots, key=lambda r: math.dist(r["pos"], pos))` finds the nearest. In `assign`, check for an empty list first, then call `strategy(robots, pos)`.
@@@
title: Robot factory
kind: build
time: 8 min
@@ prompt
Build a factory for robot types, using a dict instead of `if/elif`:

- `register(kind, cls)`: add a robot type.
- `create_robot(kind)`: return a **new** robot of that type.
@@ starter
class Forklift:
    def speed(self):
        return 1.5


class Drone:
    def speed(self):
        return 5.0


ROBOTS = {}


def register(kind, cls):
    pass


def create_robot(kind):
    pass


register("forklift", Forklift)
register("drone", Drone)
print(create_robot("drone").speed())   # 5.0
@@ tests
def test_creates_registered_type():
    assert isinstance(create_robot("drone"), Drone)
    assert isinstance(create_robot("forklift"), Forklift)

def test_each_call_creates_a_new_robot():
    assert create_robot("drone") is not create_robot("drone")

def test_new_types_plug_in():
    class Boat:
        pass
    register("boat", Boat)
    assert isinstance(create_robot("boat"), Boat)
@@ solution
class Forklift:
    def speed(self):
        return 1.5


class Drone:
    def speed(self):
        return 5.0


ROBOTS = {}


def register(kind, cls):
    ROBOTS[kind] = cls


def create_robot(kind):
    return ROBOTS[kind]()


register("forklift", Forklift)
register("drone", Drone)
print(create_robot("drone").speed())
@@ hint
Store the **class** in the dict, not an instance. `ROBOTS[kind]()` then creates a new robot on every call.
@@@
title: Testable task service
kind: build
time: 8 min
@@ prompt
`TaskService` creates its own `Database`, so it can't be tested without one.

- Change `TaskService` to **receive** its database.
- Write a `FakeDatabase` that stores saved tasks in a `saved` list.
@@ starter
class Database:
    def save(self, task):
        raise RuntimeError("no real database in tests")


class TaskService:
    def __init__(self):
        self.db = Database()

    def add(self, task):
        self.db.save(task)


class FakeDatabase:
    pass


fake = FakeDatabase()
TaskService(fake).add("T1")
print(fake.saved)   # ['T1']
@@ tests
def test_service_saves_to_given_database():
    fake = FakeDatabase()
    service = TaskService(fake)
    service.add("T1")
    service.add("T2")
    assert fake.saved == ["T1", "T2"]

def test_fakes_are_independent():
    a, b = FakeDatabase(), FakeDatabase()
    TaskService(a).add("T1")
    assert b.saved == []

def test_works_with_any_database():
    class Spy:
        def __init__(self):
            self.calls = 0
        def save(self, task):
            self.calls += 1
    spy = Spy()
    TaskService(spy).add("T1")
    assert spy.calls == 1
@@ solution
class Database:
    def save(self, task):
        raise RuntimeError("no real database in tests")


class TaskService:
    def __init__(self, db):
        self.db = db

    def add(self, task):
        self.db.save(task)


class FakeDatabase:
    def __init__(self):
        self.saved = []

    def save(self, task):
        self.saved.append(task)


fake = FakeDatabase()
TaskService(fake).add("T1")
print(fake.saved)
@@ hint
`TaskService.__init__(self, db)` stores `self.db = db`. `FakeDatabase` needs its own `saved` list in `__init__` and a `save()` method that appends to it.
@@@
title: Retry decorator
kind: build
time: 12 min
@@ prompt
Scanners sometimes fail. Write a `@retry` decorator:

- Call the function up to **3** times, and return the first successful result.
- If all 3 attempts fail, raise the last error.
- Keep the function's name with `functools.wraps`.
@@ starter
import functools


def retry(func):
    pass


attempts = 0

@retry
def scan():
    global attempts
    attempts += 1
    if attempts < 3:
        raise ConnectionError("scanner timeout")
    return "scanned"

print(scan(), "after", attempts, "attempts")   # scanned after 3 attempts
@@ tests
def make_flaky(fail_times, exc=ConnectionError):
    calls = []
    def scan(shelf, fast=False):
        calls.append(shelf)
        if len(calls) <= fail_times:
            raise exc("boom")
        return (shelf, fast)
    return scan, calls

def test_returns_after_failures():
    scan, calls = make_flaky(2)
    assert retry(scan)("A1") == ("A1", False)
    assert len(calls) == 3

def test_stops_after_success():
    scan, calls = make_flaky(0)
    retry(scan)("A1")
    assert len(calls) == 1

def test_raises_after_three_failures():
    scan, calls = make_flaky(10, ValueError)
    with raises(ValueError):
        retry(scan)("A1")
    assert len(calls) == 3

def test_passes_arguments():
    scan, _ = make_flaky(0)
    assert retry(scan)("A1", fast=True) == ("A1", True)

def test_keeps_function_name():
    scan, _ = make_flaky(0)
    assert retry(scan).__name__ == "scan"
@@ solution
import functools


def retry(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        for attempt in range(3):
            try:
                return func(*args, **kwargs)
            except Exception as error:
                last_error = error
        raise last_error
    return wrapper


attempts = 0

@retry
def scan():
    global attempts
    attempts += 1
    if attempts < 3:
        raise ConnectionError("scanner timeout")
    return "scanned"

print(scan(), "after", attempts, "attempts")
@@ hint
Inside `wrapper`, loop 3 times: `try: return func(*args, **kwargs)`, and in `except`, remember the error. After the loop, `raise` it.
@@ followup
<details><summary>How would you make the number of attempts configurable, like <code>@retry(5)</code>?</summary>

Add one more layer: `retry(times)` returns the decorator.

~~~python
def retry(times):
    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(times):
                try:
                    return func(*args, **kwargs)
                except Exception as error:
                    last_error = error
            raise last_error
        return wrapper
    return decorator
~~~
</details>
@@@
title: Task notifications
kind: build
time: 8 min
@@ prompt
Build a `TaskManager` that notifies listeners when a task is completed:

- `subscribe(listener)`: add a function to call.
- `unsubscribe(listener)`: remove it.
- `complete(task)`: call every listener with `task`, in the order they subscribed.
@@ starter
class TaskManager:
    pass


manager = TaskManager()
manager.subscribe(lambda task: print("email:", task))
manager.subscribe(lambda task: print("dashboard:", task))
manager.complete("T1")   # email: T1, then dashboard: T1
@@ tests
def test_listeners_called_in_order():
    manager, seen = TaskManager(), []
    manager.subscribe(lambda t: seen.append(("a", t)))
    manager.subscribe(lambda t: seen.append(("b", t)))
    manager.complete("T1")
    assert seen == [("a", "T1"), ("b", "T1")]

def test_unsubscribe():
    manager, seen = TaskManager(), []
    manager.subscribe(seen.append)
    manager.unsubscribe(seen.append)
    manager.complete("T1")
    assert seen == []

def test_no_listeners_is_fine():
    TaskManager().complete("T1")

def test_managers_are_independent():
    a, b, seen = TaskManager(), TaskManager(), []
    a.subscribe(seen.append)
    b.complete("T1")
    assert seen == []
@@ solution
class TaskManager:
    def __init__(self):
        self.listeners = []

    def subscribe(self, listener):
        self.listeners.append(listener)

    def unsubscribe(self, listener):
        self.listeners.remove(listener)

    def complete(self, task):
        for listener in self.listeners:
            listener(task)


manager = TaskManager()
manager.subscribe(lambda task: print("email:", task))
manager.subscribe(lambda task: print("dashboard:", task))
manager.complete("T1")
@@ hint
Keep a list of listeners on `self`, created in `__init__`. `complete()` loops over it and calls each one.
@@@
title: Vendor robot adapter
kind: build
time: 6 min
@@ prompt
Your code calls `robot.move(meters)` and reads `robot.battery`. A vendor's robot only has `move_cm(cm)` and `get_charge()`. Write `VendorAdapter` so the vendor robot fits your code.
@@ starter
class VendorRobot:
    def __init__(self):
        self.charge = 90

    def move_cm(self, cm):
        return f"moved {cm} cm"

    def get_charge(self):
        return self.charge


class VendorAdapter:
    pass


robot = VendorAdapter(VendorRobot())
print(robot.move(2))   # moved 200 cm
print(robot.battery)   # 90
@@ tests
def test_move_converts_meters():
    assert VendorAdapter(VendorRobot()).move(2) == "moved 200 cm"

def test_battery_reads_vendor_charge():
    vendor = VendorRobot()
    vendor.charge = 40
    assert VendorAdapter(vendor).battery == 40

def test_works_in_your_code():
    def go(robot):
        return robot.move(1)
    assert go(VendorAdapter(VendorRobot())) == "moved 100 cm"
@@ solution
class VendorRobot:
    def __init__(self):
        self.charge = 90

    def move_cm(self, cm):
        return f"moved {cm} cm"

    def get_charge(self):
        return self.charge


class VendorAdapter:
    def __init__(self, robot):
        self.robot = robot

    def move(self, meters):
        return self.robot.move_cm(meters * 100)

    @property
    def battery(self):
        return self.robot.get_charge()


robot = VendorAdapter(VendorRobot())
print(robot.move(2))
print(robot.battery)
@@ hint
Store the vendor robot in `__init__`. `move()` converts meters to centimetres, and a `battery` property calls `get_charge()`.
```
