# Teaching Notes & User Preferences

- **语言**：简体中文，技术术语保留英文原名（如 `ControllerManager`、`ResourceManager`、`CommandInterface`、`SCHED_FIFO`）。
- **学习者画像**：
  - 熟悉 C++14/17（智能指针、多态、模板、RAII、并发原语可直接作为背景知识）。
  - 有嵌入式 Linux 与机器人开发经验（熟悉 `SCHED_FIFO`、`mlockall`、CPU 亲和性、实时抖动、CAN/EtherCAT/串口驱动等概念，善用这些类比）。
  - 熟悉 ROS 2 Navigation2 基本架构（熟悉 Lifecycle Node、pluginlib、Action/Topic/Service、TF、Executor 模型，善用 Nav2 类比）。
- **每课固定 6 步结构**：
  1. 设计目的
  2. 核心概念
  3. 结合真实源码讲解（引用当前仓库真实文件与行号）
  4. 分析关键类和函数
  5. 实际运行或代码示例（兼顾本地阅读与远端真实 ROS 2 设备运行）
  6. 检验理解（交互式测验 + 对话思考题）
- **环境备注**：本地为 macOS，无 ROS 2 运行时；真实 ROS 2 环境在其他设备上。提供的 CLI/Launch 示例需可直接复制到目标 ROS 2 Linux 设备验证。
- **规划的学习路线（从整体到具体）**：
  1. 整体架构与实时控制主循环（`ros2_control_node`、`ControllerManager`、RT/Non-RT 线程分离）
  2. `ResourceManager` 与 Hardware Interface 抽象（State/Command Interface、所有权与资源借用）
  3. 编写自定义 Hardware Interface 插件（URDF `<ros2_control>` 解析、`SystemInterface` 生命周期与 `read/write`）
  4. `ControllerInterface` 与实时控制器开发（生命周期、接口声明、`realtime_tools` 跨线程通信）
  5. 控制器切换与级联控制（`switch_controller`、模式切换、Chained Controllers、Fallback）
  6. 打通 Nav2 / MoveIt 2 到真实硬件的完整闭环（`diff_drive_controller` / `joint_trajectory_controller`、调优与排障）
