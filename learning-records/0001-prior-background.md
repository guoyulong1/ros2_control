# 0001 — Established Prior Engineering Background

学习者具备 C++14/17、嵌入式 Linux 机器人开发以及 ROS 2 Navigation2 架构基础。后续课程无需从零解释智能指针、多态、`SCHED_FIFO`/`mlockall` 实时调度概念或 ROS 2 Lifecycle Node / pluginlib / Executor 模型，可直接以嵌入式实时系统和 Nav2 架构作为类比锚点，直切 `ros2_control` 的核心设计取舍与源码细节。

- **Evidence**: 学习者在首轮对话中明确陈述上述技术背景，并确认目标为编写自定义 Hardware Interface、自定义实时 Controller 以及打通 Nav2/MoveIt 2 到硬件的完整链路。
- **Implications**: 课程起点定位于“系统级架构与 RT 主循环源码剖析”，跳过基础 ROS 2 概念科普；所有实操示例默认面向“本地读源码 + 远端真实 ROS 2 Linux 设备验证”的工作流。
