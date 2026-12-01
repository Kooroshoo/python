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
title: Robot dispatcher
kind: build
time: 12 min
@@ prompt
This dispatcher chooses a robot for each task. The operations team keeps asking for new rules, and every rule adds another `elif` to `assign()`.

Refactor it so a new rule can be added **without editing `assign()`**. Callers should pass the rule in, like `assign(robots, Nearest())`. Then add a third rule, `LeastBusy`, which chooses the robot with the fewest `tasks`.
@@ starter
def assign(robots, rule):
    if not robots:
        return None
    if rule == "nearest":
        best = min(robots, key=lambda r: r["distance"])
    elif rule == "charged":
        best = max(robots, key=lambda r: r["battery"])
    return best["id"]


robots = [{"id": "R1", "distance": 2, "battery": 30, "tasks": 3},
          {"id": "R2", "distance": 8, "battery": 95, "tasks": 1},
          {"id": "R3", "distance": 5, "battery": 60, "tasks": 0}]

print(assign(robots, Nearest()))       # R1
print(assign(robots, MostCharged()))   # R2
print(assign(robots, LeastBusy()))     # R3
@@ tests
ROBOTS = [{"id": "R1", "distance": 2, "battery": 30, "tasks": 3},
          {"id": "R2", "distance": 8, "battery": 95, "tasks": 1},
          {"id": "R3", "distance": 5, "battery": 60, "tasks": 0}]

def test_nearest():
    assert assign(ROBOTS, Nearest()) == "R1"

def test_most_charged():
    assert assign(ROBOTS, MostCharged()) == "R2"

def test_least_busy():
    assert assign(ROBOTS, LeastBusy()) == "R3"

def test_no_robots_returns_none():
    assert assign([], Nearest()) is None

def test_new_rules_plug_in_without_editing_assign():
    class Last:
        def pick(self, robots):
            return robots[-1]
    assert assign(ROBOTS, Last()) == "R3"
@@ solution
class Nearest:
    def pick(self, robots):
        return min(robots, key=lambda r: r["distance"])


class MostCharged:
    def pick(self, robots):
        return max(robots, key=lambda r: r["battery"])


class LeastBusy:
    def pick(self, robots):
        return min(robots, key=lambda r: r["tasks"])


def assign(robots, rule):
    if not robots:
        return None
    return rule.pick(robots)["id"]


robots = [{"id": "R1", "distance": 2, "battery": 30, "tasks": 3},
          {"id": "R2", "distance": 8, "battery": 95, "tasks": 1},
          {"id": "R3", "distance": 5, "battery": 60, "tasks": 0}]

print(assign(robots, Nearest()))
print(assign(robots, MostCharged()))
print(assign(robots, LeastBusy()))
@@ hint
Give each rule its own class with the same method, for example `pick(robots)`. Then `assign()` just calls `rule.pick(robots)`, whatever the rule is.
@@ followup
<details><summary>Could the rules be plain functions instead of classes?</summary>

Yes: `assign(robots, nearest)` and `rule(robots)` work just as well. Classes are worth it when a rule needs settings, like `MinBattery(20)`.
</details>
@@@
title: Robot factory
kind: build
time: 10 min
@@ prompt
Robots are created from config names like `"drone"`, and the same `if/elif` is copied everywhere a robot is built. Adding a robot type means finding and editing every copy.

Move robot creation into a `RobotFactory` with `register(kind, cls)` and `create(kind)`, so new types are added in one place. Then add a `Boat` with a speed of `3.0`.
@@ starter
class Forklift:
    def speed(self):
        return 1.5


class Drone:
    def speed(self):
        return 5.0


def load_robot(kind):
    if kind == "forklift":
        return Forklift()
    elif kind == "drone":
        return Drone()


def add_spare(kind):
    if kind == "forklift":
        return Forklift()
    elif kind == "drone":
        return Drone()


factory = RobotFactory()
factory.register("forklift", Forklift)
factory.register("drone", Drone)
factory.register("boat", Boat)
print(factory.create("boat").speed())   # 3.0
@@ tests
def make_factory():
    factory = RobotFactory()
    factory.register("forklift", Forklift)
    factory.register("drone", Drone)
    return factory

def test_creates_registered_types():
    factory = make_factory()
    assert isinstance(factory.create("drone"), Drone)
    assert isinstance(factory.create("forklift"), Forklift)

def test_each_call_creates_a_new_robot():
    factory = make_factory()
    assert factory.create("drone") is not factory.create("drone")

def test_boat():
    factory = make_factory()
    factory.register("boat", Boat)
    assert factory.create("boat").speed() == 3.0

def test_factories_are_independent():
    a, b = RobotFactory(), RobotFactory()
    a.register("robot", Drone)
    b.register("robot", Forklift)
    assert isinstance(a.create("robot"), Drone)
@@ solution
class Forklift:
    def speed(self):
        return 1.5


class Drone:
    def speed(self):
        return 5.0


class Boat:
    def speed(self):
        return 3.0


class RobotFactory:
    def __init__(self):
        self.robots = {}

    def register(self, kind, cls):
        self.robots[kind] = cls

    def create(self, kind):
        return self.robots[kind]()


factory = RobotFactory()
factory.register("forklift", Forklift)
factory.register("drone", Drone)
factory.register("boat", Boat)
print(factory.create("boat").speed())
@@ hint
Keep a dict of `kind -> class` on `self`. Store the **class**, not an instance, so `self.robots[kind]()` creates a new robot on every call.
@@@
title: Testable task service
kind: build
time: 8 min
@@ prompt
`TaskService` saves every task to the production database. You've been asked to unit-test `add()`, but right now every test run would write real data.

Change `TaskService` so a test can give it a stand-in database. Then write a `FakeDatabase` that keeps saved tasks in a `saved` list instead.
@@ starter
class Database:
    def save(self, task):
        print("writing to production:", task)


class TaskService:
    def __init__(self):
        self.db = Database()

    def add(self, task):
        self.db.save(task)


fake = FakeDatabase()
service = TaskService(fake)
service.add("T1")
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
        print("writing to production:", task)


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
service = TaskService(fake)
service.add("T1")
print(fake.saved)
@@ hint
Pass the database into `__init__` instead of creating it there. `FakeDatabase` only needs a `save(task)` method, the same as the real one, plus its own `saved` list.
@@ followup
<details><summary>How does production code create a <code>TaskService</code> now?</summary>

It passes the real database in: `TaskService(Database())`. `TaskService` itself never changes; only the caller decides which database it gets.
</details>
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
time: 10 min
@@ prompt
When a task is completed, `TaskManager` emails the team and updates the dashboard. Now metrics needs to know as well, and more listeners will follow.

Refactor `TaskManager` so it **never needs editing** for a new listener: listeners call `subscribe(observer)`, and `complete(task)` calls `update(task)` on each one, in order. Then add a `Metrics` observer whose `count` tracks completed tasks.
@@ starter
class Email:
    def update(self, task):
        print("email:", task)


class Dashboard:
    def update(self, task):
        print("dashboard:", task)


class TaskManager:
    def __init__(self):
        self.email = Email()
        self.dashboard = Dashboard()

    def complete(self, task):
        self.email.update(task)
        self.dashboard.update(task)


manager = TaskManager()
metrics = Metrics()
manager.subscribe(Email())
manager.subscribe(metrics)
manager.complete("T1")   # email: T1
print(metrics.count)     # 1
@@ tests
class Recorder:
    def __init__(self, name, seen):
        self.name = name
        self.seen = seen

    def update(self, task):
        self.seen.append((self.name, task))

def test_observers_notified_in_order():
    manager, seen = TaskManager(), []
    manager.subscribe(Recorder("a", seen))
    manager.subscribe(Recorder("b", seen))
    manager.complete("T1")
    assert seen == [("a", "T1"), ("b", "T1")]

def test_metrics_counts_completed_tasks():
    manager, metrics = TaskManager(), Metrics()
    manager.subscribe(metrics)
    manager.complete("T1")
    manager.complete("T2")
    assert metrics.count == 2

def test_no_observers_is_fine():
    TaskManager().complete("T1")

def test_managers_are_independent():
    a, b, seen = TaskManager(), TaskManager(), []
    a.subscribe(Recorder("a", seen))
    b.complete("T1")
    assert seen == []
@@ solution
class Email:
    def update(self, task):
        print("email:", task)


class Dashboard:
    def update(self, task):
        print("dashboard:", task)


class Metrics:
    def __init__(self):
        self.count = 0

    def update(self, task):
        self.count += 1


class TaskManager:
    def __init__(self):
        self.observers = []

    def subscribe(self, observer):
        self.observers.append(observer)

    def complete(self, task):
        for observer in self.observers:
            observer.update(task)


manager = TaskManager()
metrics = Metrics()
manager.subscribe(Email())
manager.subscribe(metrics)
manager.complete("T1")
print(metrics.count)
@@ hint
Replace the hard-coded `email` and `dashboard` with a list of observers created in `__init__`. `complete()` loops over it and calls `observer.update(task)`.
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
