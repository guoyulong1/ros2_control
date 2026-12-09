# ros2_control 研究笔记

## 元信息

- 仓库路径：`/Users/yulong/workspace/ros2_control`
- 当前分支：`master`（`git rev-parse --abbrev-ref HEAD`）。最近一次提交是 `a63bba88`。本机 `origin` 是 `https://github.com/guoyulong1/ros2_control.git`。README 指向的上游文档仓库是 `https://github.com/ros-controls/ros2_control`。
- 查看日期：2026-12-08。
- 版本提示：各 `package.xml` 的 `<version>` 都是 `6.14.0`。
- Distro：本仓库 `README.md` 的表格把 **Rolling** 和 **Lyrical** 都对应到 `master`。文档链接写的是 `https://control.ros.org/master/index.html`。`https://control.ros.org/master/doc/getting_started/getting_started.html` 与 `https://control.ros.org/rolling/doc/getting_started/getting_started.html` 在本次抓取中标题都是 “ROS2_Control: Rolling Dec 2026”，并写明这是 development version，最新发行版请看 Lyrical。因此下文官方站点引用用 rolling / master 这两份开发文档，不把本 checkout 当成 Humble 或 Jazzy 分支。
- 主要资料：本仓库源码与 `*.rst`；`https://control.ros.org/` 上的 rolling/master 页；MoveIt 与 Nav2 的官方站点。第三方博客、ROSCon/meetup PDF 未当作证据。

## 阅读说明

正文里每一段事实后面的括号是当时打开的文件或页面。这些段落归入「已核实事实」。

「推断与未核实」只放：各项目各自的职责说明推出来的差别、文档和代码对不上的地方、以及没有打开的内容。没有在源码或官方页面里看到的 API 名、话题名、更新频率，不写进事实段。

# 1. ros2_control 解决什么问题

`ros2_control` 是用 ROS 2 做机器人（实时）控制的框架，是 ROS 1 里 `ros_control` 包的重写。站点写明它的目标是简化接入新硬件，并克服一些缺点。那一页没有列出这些缺点是什么。

（https://control.ros.org/rolling/index.html 。同日抓取 https://control.ros.org/master/index.html 没有返回正文，首页陈述以 rolling 这一页为准。README 仍把 master 文档链到 `/master/index.html`。）

Controller Manager 是框架里的主组件。它管理控制器的生命周期、对硬件接口的访问，并向 ROS 侧提供服务。控制硬件时，主控制环希望抖动尽量小。主线程会尝试把调度设成 `SCHED_FIFO`、优先级 50。普通 Linux 内核偏重吞吐，不适合直接做硬件控制。

（`controller_manager/doc/userdoc.rst`，Controller Manager 与 Determinism）

Resource Manager 把物理硬件及其驱动（称为 hardware components）抽象给框架。组件用 `pluginlib` 加载。这层抽象让已经实现的硬件组件（例如机器人和夹爪）可以复用，也允许把状态接口和命令接口拆到不同的通信库上，例如电机控制和编码器读取各用一套库。

（https://control.ros.org/master/doc/getting_started/getting_started.html ，Resource Manager）

控制器按控制理论来写：比较参考值和测量输出，用误差计算系统输入。它们派生自 `controller_interface` 里的 `ControllerInterface`，并用 `pluginlib` 导出。具体控制器实现（例如 ForwardCommandController）在 **另一个仓库** `ros2_controllers`，不在本树。

（同上，Controllers）

本仓库的 mock 组件把命令镜像到状态，用来在没有真硬件时测试框架内部的连通，包括控制器、broadcaster、launch，以及和 MoveIt 一类系统的集成。文档把这说成缩短在真机上调试的时间。

（`hardware_interface/doc/mock_components_userdoc.rst`，Mock Components）

# 2. 与 ROS 2、硬件驱动、控制器的关系

框架跑在 ROS 2 上。`ControllerManager` 继承 `rclcpp::Node`。它订阅 `robot_description`（`std_msgs::msg::String`，例如来自 `robot_state_publisher`），内容是 URDF XML。文档写明目前还不支持重新加载 URDF。`<ros2_control>` 里声明的关节都必须出现在这份 URDF 里。

（`controller_manager/include/controller_manager/controller_manager.hpp`，类声明与 `robot_description_callback`；`controller_manager/doc/userdoc.rst`，Subscribers）

用户通过 Controller Manager 的服务进出框架。服务定义在本仓库 `controller_manager_msgs/srv/`：`CleanupController`、`ConfigureController`、`ListControllerTypes`、`ListControllers`、`ListHardwareComponents`、`ListHardwareInterfaces`、`LoadController`、`ReloadControllerLibraries`、`SetHardwareComponentState`、`SwitchController`、`UnloadController`。命令行入口是 `ros2 control`，由 `ros2controlcli` 接到 `ros2cli`。

（https://control.ros.org/master/doc/getting_started/getting_started.html ，User Interfaces；`controller_manager_msgs/package.xml`；`ros2controlcli/doc/userdoc.rst`）

硬件驱动不是本仓库里的现成机器人驱动。驱动写成硬件组件插件，在 URDF 的 `<ros2_control>` 里用 `<plugin>library_name/ClassName</plugin>` 点名。Resource Manager 解析 URDF，加载这些插件，并持有它们的 state / command interfaces。插件本身通常在下游或厂商包里，例如文档示例用的 `ros2_control_demo_hardware/...` 属于 `ros2_control_demos`，不在本树。

（`hardware_interface/include/hardware_interface/resource_manager.hpp`，从 URDF 加载组件的构造函数说明；`hardware_interface/doc/hardware_interface_types_userdoc.rst`，Overview；https://control.ros.org/master/doc/getting_started/getting_started.html ，Hardware Description in URDF）

控制器也是插件。参数 `<controller_name>.type` 是 `pluginlib` 导出的类名。Controller Manager 负责加载、配置、激活、停用、卸载，并在接口冲突时拒绝访问。控制器基类在本仓库；常用控制器在 `ros2_controllers`。

（`controller_manager/doc/userdoc.rst`，Parameters；https://control.ros.org/master/doc/getting_started/getting_started.html ，Controller Manager 与 Controllers；https://control.ros.org/rolling/index.html ，仓库列表）

官方站点把整个框架拆成多个 GitHub 仓库。其中 **本仓库** 被写成 “the main interfaces and components of the framework”。`ros2_controllers` 是常用控制器（forward command、joint trajectory、differential drive 等）。`ros2_control_demos` 被标成未发行的示例仓库。同页还列出 `control_toolbox`、`realtime_tools`、`control_msgs`、`kinematics_interface`、`gz_ros2_control`、`topic_based_hardware_interfaces`、`mujoco_ros2_control` 等，它们都不在本 checkout 的包列表里。本仓库 `ros_controls.rolling.repos` 也把 `ros2_controllers` 和 `ros2_control_demos` 写成独立 git URL。

（https://control.ros.org/rolling/index.html ，`ros2_control` Repositories；`ros_controls.rolling.repos`）

# 3. 核心架构与执行流程

## 3.1 三个角色

Controller Manager 连接控制器一侧和硬件抽象一侧，也是 ROS 服务的入口。官方入门页写：它本身不带 executor，以便嵌进别的进程；通常仍用 `controller_manager` 包里的 `ros2_control_node`。本 checkout 里，`ros2_control_node` 把 `ControllerManager` 加进 executor 并 `spin()`，控制环跑在另一条线程上。类注释也写明，这条确定性环不依赖 executor（见源码里的 issue #260 注释）。

（https://control.ros.org/master/doc/getting_started/getting_started.html ，Controller Manager；`controller_manager/src/ros2_control_node.cpp` 末尾的 `executor->add_node` / `spin`；`controller_manager/include/controller_manager/controller_manager.hpp`，`deterministic_callback_group_` 附近的注释）

Resource Manager 加载硬件插件，管理组件生命周期以及 state / command interfaces。控制环里由它的 `read()` / `write()` 和硬件通信。

（https://control.ros.org/master/doc/getting_started/getting_started.html ，Resource Manager；`hardware_interface/include/hardware_interface/resource_manager.hpp`）

控制器在环内通过 `update()` 读到最新状态，并写命令接口。链式控制器另外实现 `update_reference_from_subscribers()` 和 `update_and_write_commands()`。这三个函数以及硬件的 `read()` / `write()` 都在实时环里，注释要求它们实时安全、线程安全。

（`controller_interface/include/controller_interface/controller_interface_base.hpp`，`update`；`controller_interface/include/controller_interface/chainable_controller_interface.hpp`）

## 3.2 read / update / write

`ros2_control_node` 的循环体按这个顺序调用：

1. `cm->read(trigger_clock->now(), measured_period)`
2. `cm->update(...)`
3. `cm->write(...)`

然后按仿真时间、阻塞式 read/write，或周期睡眠等待下一拍。

（`controller_manager/src/ros2_control_node.cpp`，`while (rclcpp::ok())` 循环）

`ControllerManager::read` 把调用转给 `resource_manager_->read`。硬件 `read()` 要把物理读数写进导出的 state interfaces。`read()` 失败时，Controller Manager 会停掉对应硬件组件，并停用用到这些硬件的控制器。

（`controller_manager/include/controller_manager/controller_manager.hpp`，`read` 的注释；`controller_manager/src/controller_manager.cpp`，`ControllerManager::read`；`hardware_interface/include/hardware_interface/hardware_component_interface.hpp`，`read` / `trigger_read`）

`ControllerManager::update` 遍历实时控制器列表，对处于 active 的控制器调用更新。若正在切换且 `activate_asap` 为假，会跳过正在切换的控制器。异步控制器在被停用请求命中时也会跳过这一拍。控制器自身的 `update_rate` 不小于 Controller Manager 的 `update_rate` 时，按 Controller Manager 的节拍跑。

（`controller_manager/src/controller_manager.cpp`，`ControllerManager::update` 开头的循环）

`ControllerManager::write` 把调用转给 `resource_manager_->write`，把 command interfaces 里的值写到硬件。

（`controller_manager/include/controller_manager/controller_manager.hpp`，`write`；`controller_manager/src/controller_manager.cpp`，`ControllerManager::write`）

官方入门页把整圈收成一句话：控制环由 CM 的 `update()` 管理，它从硬件读、更新所有活动控制器的输出、再写回组件。本 checkout 的可执行文件把这三步拆成 `read` / `update` / `write` 三个公开方法。两处说的是同一圈循环，方法边界以本树源码为准。

（https://control.ros.org/master/doc/getting_started/getting_started.html ，Controller Manager 最后一段；上一节的源码）

触发时钟：`use_sim_time` 为真时用节点自己的时钟，否则用 `RCL_STEADY_TIME`。`ros2_control_node` 用 `get_trigger_clock()->now()` 的差值作为 `measured_period`。

（`controller_manager/src/controller_manager.cpp`，`initialize_parameters` 里对 `trigger_clock_` 的赋值；`controller_manager/include/controller_manager/controller_manager.hpp`，`get_trigger_clock` 注释）

`controller_manager/doc/clocks.rst` 写：非仿真时，实时环多用 `RCL_STEADY_TIME`，非实时环多用 `RCL_ROS_TIME`；仿真时用 `RCL_ROS_TIME` 触发 `read` / `update` / `write`。同一页又写 period 由 `RCL_STEADY_TIME` 的 trigger clock 计算、因此总是单调。这句和上面的实现不一致：`use_sim_time` 为真时，period 来自 ROS 时钟，不是 Steady Clock。以 `initialize_parameters` 和 `ros2_control_node.cpp` 为准。

## 3.3 生命周期

硬件组件实现 `LifecycleNodeInterface`。文档给出的状态含义：

- `UNCONFIGURED`（`on_init`、`on_cleanup`）：已初始化，通信未开始，接口还没导入 Resource Manager。
- `INACTIVE`（`on_configure`、`on_deactivate`）：通信已建立。可以读状态。System 与 Actuator 的命令接口此时按设计不应可用；文档同时承认当前实现里命令接口仍然会被写出，并指向 issue #931。
- `ACTIVE`（`on_activate`）：可以读状态。System 与 Actuator 上电、可运动，命令接口可用，命令应送到硬件。
- `FINALIZED`（`on_shutdown`）：可以卸载，内存已清理。

（`hardware_interface/doc/lifecycle_of_a_hardware_component.rst`；`hardware_interface/include/hardware_interface/system_interface.hpp`、`actuator_interface.hpp`、`sensor_interface.hpp` 的类注释）

Sensor 没有命令接口：`on_export_command_interfaces()` 返回空，`write()` 是 `final` 且直接返回 OK。System 与 Actuator 的 `write()` 是纯虚函数，必须实现。

（`hardware_interface/include/hardware_interface/sensor_interface.hpp`；`system_interface.hpp`；`actuator_interface.hpp`）

控制器基类也实现 `LifecycleNodeInterface`，内部持有一个 `rclcpp_lifecycle::LifecycleNode`（构造时关掉了 LifecycleNode 自带的 service interfaces）。官方入门页说控制器生命周期基于 LifecycleNode 的状态机。本仓库文档给出的操作顺序是 `load_controller`、`configure_controller`、`switch_controllers`（激活）、`cleanup_controller`、`unload_controller`。硬件组件可用 `hardware_spawner` 做 `--configure` 或 `--activate`（激活前默认会先 configure）。

（`controller_interface/include/controller_interface/controller_interface_base.hpp`；`controller_interface/src/controller_interface_base.cpp`，`impl_->node_ = std::make_shared<rclcpp_lifecycle::LifecycleNode>`；`controller_manager/doc/userdoc.rst`，Programmatic controller lifecycle 与 `hardware_spawner`；https://control.ros.org/master/doc/getting_started/getting_started.html ，Controllers）

本笔记没有打开 ROS 2 的 Node Lifecycle Design 原文，所以不转述那份设计文档里的完整状态表。

## 3.4 链式控制器

链式（cascade）只覆盖串行串联。Controller Manager 先更新 preceding 控制器，再更新 following 控制器。没有链式关系的控制器保持加载顺序。

（`controller_manager/doc/controller_chaining.rst`，开头与 “The controller manager updates preceding controllers...”）

`ChainableControllerInterface` 必须实现 `on_export_reference_interfaces_list()`。`on_export_state_interfaces_list()` 可选。reference 接口被别的控制器占用时，该控制器进入 chained mode，并应关掉外部订阅，避免两路命令并发。只被别人读取 state 接口时，不会因此进入 chained mode。

（`controller_interface/include/controller_interface/chainable_controller_interface.hpp`；`controller_manager/doc/controller_chaining.rst`，Activation 之前的 note）

激活必须先激活 following，再激活 preceding。停用相反。不能从链的中间拆开。`switch_controllers` 可以把整条链放在一个列表里。`spawner` 的 `--activate-as-group` 可以一次激活整组。

（`controller_manager/doc/controller_chaining.rst`，Activation and Deactivation）

非链式的 `ControllerInterface` 固定：`is_chainable()` 为假，不导出 state / reference 接口，不能进入 chained mode。

（`controller_interface/include/controller_interface/controller_interface.hpp`）

## 3.5 异步

本 checkout 有异步控制器和异步硬件组件。

控制器：`is_async: true` 时，`update()` 在单独线程里跑，避免一次过长的 `update()` 拖住主环。文档写明这对已有控制器是透明的，不用改控制器代码。异步线程使用 FIFO。可选 `async_parameters.thread_priority`（0–99，不设则继承 Controller Manager 线程）和 `cpu_affinity`。该页的 YAML **示例**把 Controller Manager 写成 100 Hz、异步控制器写成 20 Hz。这是示例，不是本笔记从参数定义里读到的默认值。

（`controller_manager/doc/async_updates.rst`；`controller_manager/doc/running_controllers_asynchronously.rst`）

硬件：URDF 里 `is_async="true"`。`properties` 里可以设 `thread_priority`（默认 50）、`affinity`、`scheduling_policy`、`print_warnings`。`scheduling_policy` 的取值是 `synchronized`（默认，仍由 Controller Manager 触发 read/write）、`detached`（组件自己计时）、`self_paced`（由阻塞的 `read()` 定节拍）。异步时线程使用 FIFO。

（`hardware_interface/doc/asynchronous_components.rst`）

`HardwareComponentInterface::trigger_read` 的注释写明：按 `HardwareInfo` 同步或异步地触发 `read()`。

（`hardware_interface/include/hardware_interface/hardware_component_interface.hpp`，`trigger_read`）

# 4. 本仓库的主要包及职责

包列表来自本树每个 `package.xml`，没有增删。版本都是 `6.14.0`。

| 包 | `package.xml` 里的职责 |
| --- | --- |
| `ros2_control` | 元包，描述为 “Metapackage for ROS2 control related packages”。网站是 `https://control.ros.org`。 |
| `controller_manager` | “The main runnable entrypoint of ros2_control and home of controller management and resource management.” 可执行文件是 `ros2_control_node`。 |
| `controller_interface` | 控制器基类，以及控制器里常用传感器类型的 semantic components。 |
| `controller_manager_msgs` | Controller Manager 的消息和服务。许可证是 BSD。 |
| `hardware_interface` | 硬件抽象基类及其工具。 |
| `hardware_interface_testing` | 框架常用测试夹具。 |
| `joint_limits` | 在控制器或硬件里处理关节限位的接口；并实现位置-速度-加速度等接口的 Saturation Joint Limiter。 |
| `transmission_interface` | 机械传动的数据结构，以及在 actuator 空间和 joint 空间之间传递数值的方法。 |
| `ros2controlcli` | ros2_control 的 ROS 2 命令行工具。 |
| `rqt_controller_manager` | 与 Controller Manager 交互的图形前端。 |
| `ros2_control_test_assets` | 栈内共享的测试资源。 |

元包 `ros2_control` 的 `exec_depend` 包括：`controller_interface`、`controller_manager`、`controller_manager_msgs`、`hardware_interface`、`joint_limits`、`ros2_control_test_assets`、`ros2controlcli`、`transmission_interface`。它 **没有** `exec_depend` `rqt_controller_manager` 或 `hardware_interface_testing`。这两个包仍在本树中。

（以上各包的 `package.xml`）

## 不在本树里、但官方文档点名的相关仓库

下列名字在本 checkout 的 `package.xml` 搜索结果里不存在。它们出现在官方仓库列表和/或 `ros_controls.rolling.repos`：

- `ros2_controllers`：`https://github.com/ros-controls/ros2_controllers.git`。官方索引写：“Commonly used and generalized controllers for ros2_control framework that are ready to use with many robots, MoveIt2 and Nav2.” 同页列出的控制器和 broadcaster（例如 Joint Trajectory Controller、Differential Drive Controller、Joint State Broadcaster）都属于那个仓库，不是本仓库的包。
- `ros2_control_demos`：`https://github.com/ros-controls/ros2_control_demos.git`。官方首页把它列为示例实现。入门页的 RRBot URDF、YAML、launch 示例也指向这个仓库。
- 同页还列出、本树没有对应包的：`control_toolbox`、`realtime_tools`、`control_msgs`、`kinematics_interface`、`gz_ros2_control`、`topic_based_hardware_interfaces`、`mujoco_ros2_control`、`onnxruntime_vendor`，以及文档/工程用的 `roadmap`、`ros2_control_ci`、`control.ros.org` 等。

（https://control.ros.org/rolling/index.html ；https://control.ros.org/rolling/doc/ros2_controllers/doc/controllers_index.html ；`ros_controls.rolling.repos`；本树 `package.xml` 的 glob 结果）

# 5. 重要接口与抽象

## 5.1 硬件组件类型

三种插件基类：

- `SystemInterface`：复杂多关节系统，例如工业机器人或人形机器人。可读可写。官方入门页补充：和 Actuator 的差别包括可以使用复杂传动（例如人形的手），并且用在只有一条逻辑通信通道的时候（例子是 KUKA-RSI）。
- `ActuatorInterface`：单自由度执行器，例如传送带或电机。可读可写。官方页写：一个实现对应一个关节；若硬件是模块化的（例如每个电机独立 CAN），多自由度机器人也可以用多个 Actuator。读不是必须的。
- `SensorInterface`：独立传感器，例如力传感器或 IMU。只有读。

运行时还有一个 `HardwareComponent` 包装类，持有 `std::unique_ptr<HardwareComponentInterface>`。插件作者继承的是 `ActuatorInterface` / `SensorInterface` / `SystemInterface`，不是这个包装类。

（`hardware_interface/include/hardware_interface/hardware_component_interface.hpp` 类注释；三个 `*_interface.hpp`；`hardware_interface/include/hardware_interface/hardware_component.hpp`；https://control.ros.org/master/doc/getting_started/getting_started.html ，Hardware Components）

URDF 里用 `<ros2_control type="system|sensor|actuator">` 描述。组件下可以有 `<joint>`、`<sensor>`、`<gpio>`。`<gpio>` 表示不能归到关节或传感器上的端口，三种硬件类型都可以带它。

（`hardware_interface/doc/hardware_interface_types_userdoc.rst`，Joints / Sensors / GPIOs）

## 5.2 CommandInterface 与 StateInterface

二者都是 `Handle` 的子类。简单情况下名字是 `<joint>/<interface>`。`CommandInterface` 禁止拷贝，注释写明这是为了避免对同一资源同时写。`StateInterface` 是只读句柄。

（`hardware_interface/include/hardware_interface/handle.hpp`，`StateInterface` 与 `CommandInterface`；`controller_interface/include/controller_interface/controller_interface_base.hpp`，`command_interface_configuration` 注释；`controller_manager/doc/controller_chaining.rst`，Nomenclature）

本树常量名（`hardware_interface/types/hardware_interface_type_values.hpp`）：`position`、`velocity`、`acceleration`、`effort`、`torque`、`force`、`current`、`temperature`，以及增益相关的 `proportional`、`integral`、`derivative`、`integral_clamp_max`、`integral_clamp_min`、`feedforward`。接口名不限于这些字符串；URDF 里的 `name` 由用户给定。

默认数据类型是 `double`。文档列出的其它类型：`float32`、`bool`、`uint8`、`int8`、`uint16`、`int16`、`uint32`、`int32`、`uint64`、`int64`。`uint64` 和 `int64` 不能无损变成 double，因此不做 introspection 发布。

（`hardware_interface/doc/hardware_interface_types_userdoc.rst`，Data Types）

## 5.3 控制器接口

`ControllerInterfaceBase` 要求实现：

- `command_interface_configuration()` / `state_interface_configuration()`：声明要占用的接口。类型是 `ALL`、`INDIVIDUAL`、`NONE`、`INDIVIDUAL_BEST_EFFORT`、`REGEX`。
- `update()`：用参考和当前状态更新命令接口。
- `on_init()`。

`assign_interfaces()` 把借出的接口交给控制器；`release_interfaces()` 还回去。

（`controller_interface/include/controller_interface/controller_interface_base.hpp`）

## 5.4 Loaned interfaces 与 Resource Manager 的占用规则

`ResourceManager::claim_command_interface` / `claim_state_interface` 返回 `LoanedCommandInterface` / `LoanedStateInterface`。注释写明：资源在该对象的作用域内被占用，析构时通过 deleter 归还。命令接口同一时刻只能被一个实例占用（`command_interface_is_claimed`）。状态接口没有对应的 “已占用” 查询，注释写明它们只读，可以被多个实例使用。

（`hardware_interface/include/hardware_interface/resource_manager.hpp`，Claim 两段注释，约第 173–182 行与第 340–359 行；`loaned_command_interface.hpp`、`loaned_state_interface.hpp` 的析构）

Controller Manager 在控制器可以激活时，按控制器声明的配置向 Resource Manager 领取这些接口。命令接口冲突则不能同时激活。

（https://control.ros.org/master/doc/getting_started/getting_started.html ，“matches required and provided interfaces”；`controller_manager/doc/controller_chaining.rst`，Nomenclature 里对 `command_interface_configuration` 的说明）

## 5.5 传动

`transmission_interface::Transmission` 表示机械传动：在 actuator 空间和 joint 空间之间做 effort、velocity、position 的双向映射，功率（effort 与 flow 的乘积）保持不变。纯虚函数是 `actuator_to_joint()`、`joint_to_actuator()`、`num_actuators()`、`num_joints()`。本树实现：`SimpleTransmission`、`DifferentialTransmission`、`FourBarLinkageTransmission`，各有对应的 `TransmissionLoader`。

（`transmission_interface/include/transmission_interface/transmission.hpp`；`transmission_interface/package.xml`；`hardware_interface/doc/joints_userdoc.rst`，传动一节）

这些类 **不会**被任何硬件组件或 Gazebo 插件自动加载。每个硬件组件自己负责加载传动，把执行器读数映射到关节读数。URDF 里的 `<transmission>` 会被解析进 `HardwareInfo`（解析测试里看得到），但加载和使用仍是硬件组件的事。

（`hardware_interface/doc/joints_userdoc.rst`，`transmission_interface` 那一段）

## 5.6 关节限位

`joint_limits` 提供 `JointLimiterInterface`。`JointSaturationLimiter` 把位置、速度、加速度夹到允许范围内；因为三者物理相关，靠近位置极限时速度和加速度会被压得比单独的限值更低。`JointSoftLimiter` 继承该饱和限制器，且 `on_init()` 要求关节数为 1。

（`joint_limits/package.xml`；`joint_limits/include/joint_limits/joint_limiter_interface.hpp`；`joint_saturation_limiter.hpp`；`joint_soft_limiter.hpp`）

开关方式：`ros2_control_node` 参数 `enforce_command_limits` 作用于全部硬件组件的全部接口；关节上 `<limits enable="false"/>`；或单个 `<command_interface>` 里的 `<limits enable="false"/>`。`joint_limiting.rst` 里 “Configuration of Limits” 和 “Description of the Limiter Algorithms” 两节正文是 `tba`。本笔记没有把算法参数写成已核实内容。

（`hardware_interface/doc/joint_limiting.rst`）

`CommandInterface::set_on_set_command_limiter` 允许在 `set_value` 时挂一个限制器回调。

（`hardware_interface/include/hardware_interface/handle.hpp`，`CommandInterface`）

## 5.7 Semantic components

`semantic_components::SemanticComponentInterface` 与 `SemanticComponentCommandInterface` 用来按常见设备成组地占用 / 释放接口，分别面向只读设备和只写设备。本树头文件里有：`IMUSensor`、`ForceTorqueSensor`、`GPSSensor`、`MagneticFieldSensor`、`PoseSensor`、`RangeSensor`（只读），以及 `LedRgbDevice`（命令）。文档写明部分传感器有配套 broadcaster，那些 broadcaster 在 `ros2_controllers`，不在本树。

（`hardware_interface/doc/semantic_components.rst`；`controller_interface/include/semantic_components/semantic_component_interface.hpp`；`controller_interface/package.xml` 的 description）

# 6. 与 MoveIt 2、Navigation2 的差别

本仓库和本次打开的 `control.ros.org` 架构页 **没有**一段正式的 “ros2_control vs MoveIt 2 vs Nav2” 对照。能核实的只有各方对自己工作的陈述，以及 ros2_control 文档里点到它们的句子。对照句放在「推断与未核实」。

**ros2_control（本仓库 + 官方框架文档）**做的是实时控制环、硬件抽象、接口占用和控制器生命周期。它不在本树里实现运动规划或移动导航。mock 组件文档把 MoveIt 当作可以接到这套管线上的集成对象，不是本框架的一个模块。

（第 1–3 节的来源；`hardware_interface/doc/mock_components_userdoc.rst`）

**ros2_controllers（另一个仓库，官方索引）**写明这些通用控制器 “ready to use with many robots, MoveIt2 and Nav2”。这是项目自己的话。该页没有写 MoveIt 或 Nav2 使用哪个话题、哪个控制器类名。本笔记因此不写这些接线。

（https://control.ros.org/rolling/doc/ros2_controllers/doc/controllers_index.html ）

**MoveIt 2** 官方文档称它是 ROS 2 的机器人操作平台，包含运动规划、操作、三维感知、运动学、控制与导航。`moveit.ai` 称它是面向 ROS 的运动规划、操作和运动学框架，并把 Control 写成：通过通用接口，把按时间参数化的关节轨迹交给底层硬件控制器执行。同站 Gazebo 小节写的是 “Combine Gazebo, ROS Control, and MoveIt”。“ROS Control” 是页面原文，没有写成 `ros2_control`。运动规划概念页写：`move_group` 产出的是轨迹而不只是路径，并按关节速度、加速度约束做时间参数化。

（https://moveit.picknik.ai/main/ ；https://moveit.ai/ ；https://moveit.picknik.ai/main/doc/concepts/motion_planning.html ）

**Nav2** 官方首页称它是 ROS Navigation Stack 的后继，面向移动和水面机器人，在复杂环境里完成用户任务。它提供感知、规划、控制、定位、可视化和 behaviors：从传感器和语义数据建环境模型，规划路径，计算可行的电机命令，避障，并用行为树编排多个 server。About 页把它和 MoveIt 并列为 ROS 的应用入口和框架。

（https://docs.nav2.org/rolling/ ；https://docs.nav2.org/rolling/about_and_contact/ 在检索摘要中出现，本次完整打开的是 rolling 首页）

# 已核实事实

- 本 checkout 是 `ros2_control` 框架仓库，分支 `master`，包版本 `6.14.0`。README 把 `master` 同时对应 Rolling 与 Lyrical。
- 本树有 11 个包，见第 4 节表格。没有 `ros2_controllers`，没有 `ros2_control_demos`。
- 控制环在 `ros2_control_node` 里是 `read` → `update` → `write`。前两步分别进入 Resource Manager 的硬件读写和活动控制器的 `update()`。
- 硬件插件分 System、Actuator、Sensor。Sensor 不导出命令接口。
- 命令接口独占；状态接口可被多处读取。借用由 `Loaned*Interface` 的生命周期归还。
- 链式控制器、异步控制器（`is_async`）、异步硬件（`synchronized` / `detached` / `self_paced`）都在本树文档和头文件里。
- 传动插件不会被框架自动加载。关节限位包提供饱和限制器；算法细节文档标了 `tba`。
- 官方 `ros2_controllers` 索引写明这些控制器可用于 MoveIt2 和 Nav2。MoveIt 2 与 Nav2 官方站各自描述的是操作规划平台和移动导航框架。

# 推断与未核实

- **差别（推断，不是任一官方页的原话）：** ros2_control 占的是硬件侧的实时环：读状态、跑控制器、把命令写进驱动。MoveIt 2 自己说的是规划出带时间参数的关节轨迹，再交给底层硬件控制器。Nav2 自己说的是为移动机器人做环境建模、路径和可行的电机命令，并用行为树编排。因此三者不在同一层：后两者是面向任务的规划/导航框架，ros2_control 是它们可以接到的实时控制与硬件接口层。这个接法的依据只到官方索引那句 “ready to use with … MoveIt2 and Nav2” 以及 mock 组件提到可以和 MoveIt 集成。没有在本树或上述页面里核实具体话题名、action 名或 “必须使用某一个控制器”。
- **未核实：** `control.ros.org` 首页说要 “overcome some drawbacks”，该页没有列举缺点。没有另找一份列出缺点的一级文档，所以不写那些缺点是什么。
- **未核实 / 与本仓库 README 不一致：** rolling 与 master 的 Getting Started 都写 “The rolling branch is compatible with both Humble and Jazzy”。本仓库 README 的分支表是 Rolling、Lyrical → `master`，Humble → `humble`，Jazzy → `jazzy`。没有用编译去核对哪句对应当前上游。本笔记对 **这个 checkout** 采用 README：`master` 对应 Rolling 和 Lyrical。
- **文档与代码不一致（已对照，不采文档那句）：** `clocks.rst` 说 period 总是由 `RCL_STEADY_TIME` 计算。`initialize_parameters` 在 `use_sim_time` 为真时把 trigger clock 设为节点时钟，`ros2_control_node` 用这个时钟的差值做 period。
- **未逐行读完：** `controller_manager/doc/userdoc.rst` 后半（spawner 的全部参数）、`ControllerManager::update` 在节拍判断之后的全部逻辑、`joint_limits` 饱和算法的函数体、`doc/debugging.rst` 与 `doc/introspection.rst`。`guidelines_and_best_practices.rst` 只是指向这两页的目录，没有独立技术内容。
- **未打开：** ROS 2 Lifecycle 设计文档原文、`ros2_controllers` 与 `ros2_control_demos` 的源码、MoveIt/Nav2 与控制器之间的接口定义。因此不把 Joint Trajectory Controller、`cmd_vel` 等写成已核实的集成事实，尽管它们出现在 `ros2_controllers` 的目录名和第三方讲稿里。
- **未运行：** 没有编译或启动本仓库。以上全部来自阅读。

# 资料索引

## 本仓库文件

- `README.md`
- `ros_controls.rolling.repos`
- `doc/index.rst`
- `doc/concepts.rst`
- `doc/guidelines_and_best_practices.rst`
- `ros2_control/package.xml`
- `controller_manager/package.xml`
- `controller_manager/doc/userdoc.rst`
- `controller_manager/doc/controller_chaining.rst`
- `controller_manager/doc/async_updates.rst`
- `controller_manager/doc/running_controllers_asynchronously.rst`
- `controller_manager/doc/clocks.rst`
- `controller_manager/include/controller_manager/controller_manager.hpp`
- `controller_manager/src/controller_manager.cpp`（`initialize_parameters`、`ControllerManager::read`、`ControllerManager::update` 开头、`ControllerManager::write`、`get_trigger_clock`）
- `controller_manager/src/ros2_control_node.cpp`
- `controller_interface/package.xml`
- `controller_interface/include/controller_interface/controller_interface_base.hpp`
- `controller_interface/include/controller_interface/controller_interface.hpp`
- `controller_interface/include/controller_interface/chainable_controller_interface.hpp`
- `controller_interface/include/semantic_components/semantic_component_interface.hpp`
- `controller_interface/src/controller_interface_base.cpp`（LifecycleNode 成员的创建处）
- `controller_manager_msgs/package.xml`
- `controller_manager_msgs/srv/` 下 11 个 `.srv` 的文件名
- `hardware_interface/package.xml`
- `hardware_interface/doc/hardware_components_userdoc.rst`
- `hardware_interface/doc/hardware_interface_types_userdoc.rst`
- `hardware_interface/doc/lifecycle_of_a_hardware_component.rst`
- `hardware_interface/doc/asynchronous_components.rst`
- `hardware_interface/doc/semantic_components.rst`
- `hardware_interface/doc/joint_limiting.rst`
- `hardware_interface/doc/joints_userdoc.rst`
- `hardware_interface/doc/mock_components_userdoc.rst`
- `hardware_interface/include/hardware_interface/resource_manager.hpp`
- `hardware_interface/include/hardware_interface/hardware_component_interface.hpp`
- `hardware_interface/include/hardware_interface/hardware_component.hpp`
- `hardware_interface/include/hardware_interface/system_interface.hpp`
- `hardware_interface/include/hardware_interface/actuator_interface.hpp`
- `hardware_interface/include/hardware_interface/sensor_interface.hpp`
- `hardware_interface/include/hardware_interface/handle.hpp`
- `hardware_interface/include/hardware_interface/loaned_command_interface.hpp`
- `hardware_interface/include/hardware_interface/loaned_state_interface.hpp`
- `hardware_interface/include/hardware_interface/types/hardware_interface_type_values.hpp`
- `hardware_interface_testing/package.xml`
- `joint_limits/package.xml`
- `joint_limits/include/joint_limits/joint_limiter_interface.hpp`
- `joint_limits/include/joint_limits/joint_saturation_limiter.hpp`
- `joint_limits/include/joint_limits/joint_soft_limiter.hpp`
- `transmission_interface/package.xml`
- `transmission_interface/doc/index.rst`
- `transmission_interface/include/transmission_interface/transmission.hpp`
- `ros2controlcli/package.xml`
- `ros2controlcli/doc/userdoc.rst`
- `rqt_controller_manager/package.xml`
- `ros2_control_test_assets/package.xml`

## 打开过的官方 URL

- https://control.ros.org/rolling/index.html （有正文）
- https://control.ros.org/master/index.html （抓取结果为空，未当作事实来源）
- https://control.ros.org/rolling/doc/getting_started/getting_started.html
- https://control.ros.org/master/doc/getting_started/getting_started.html
- https://control.ros.org/rolling/doc/ros2_controllers/doc/controllers_index.html
- https://moveit.picknik.ai/main/
- https://moveit.picknik.ai/main/doc/concepts/motion_planning.html
- https://moveit.ai/
- https://docs.nav2.org/rolling/
