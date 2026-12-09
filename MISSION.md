# Mission: ROS 2 Control

## Why
掌握 ROS 2 Control 的整体架构与核心源码实现，能够从零为真实机器人编写自定义 Hardware Interface 与实时 Controller，并打通从 Nav2 / MoveIt 2 等上层规划框架到底层硬件驱动的完整实时控制链路。

## Success looks like
- 能够独立阅读并追踪 `controller_manager`、`hardware_interface`、`controller_interface` 的核心执行路径与实时/非实时线程边界。
- 能够为真实机器人编写符合实时约束的自定义 `SystemInterface` / `ActuatorInterface` / `SensorInterface` 插件，完成 URDF 配置、生命周期管理与资源导出。
- 能够编写自定义实时 Controller（如底盘、机械臂或关节控制），正确使用 `realtime_tools` 与 ROS 2 话题/服务通信且不破坏 RT 回路确定性。
- 能够将 Nav2 / MoveIt 2 的控制输出通过 `ros2_control` 完整闭环接入真实硬件或仿真环境，并能定位实时性抖动、资源冲突与生命周期切换问题。

## Constraints
- 已有基础：熟悉 C++14/17、嵌入式 Linux 与机器人开发、ROS 2 Navigation2 基本架构。
- 环境约束：当前本地设备（macOS）无 ROS 2 运行环境，真实 ROS 2 环境位于其他设备上；本地以源码精读、架构推演、静态分析为主，同时提供可在远端真实 ROS 2 设备执行的命令与代码样例。
- 教学节奏：按“整体架构 → 具体实现”循序渐进，每次只讲一个核心知识点，严格遵循 6 步结构（设计目的 → 核心概念 → 结合真实源码讲解 → 分析关键类与函数 → 实际运行/代码示例 → 理解检验）。

## Out of scope
- C++14/17 基础语法、嵌入式 Linux 实时调度基础概念的零基础科普（直接对接已有经验即可）。
- Nav2 / MoveIt 2 内部规划算法的深入原理（仅关注其与 `ros2_control` 的接口边界）。
