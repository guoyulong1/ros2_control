# ROS 2 Control Resources

## Knowledge

- [Official Docs: control.ros.org (rolling/master)](https://control.ros.org/master/index.html)
  ROS 2 Control 官方文档，涵盖架构概览、ControllerManager 参数、Hardware Interface 编写指南与实时配置。Use for: 验证官方设计规范、参数名与最新架构图。
- [Primary Source: Local `ros2_control` Checkout](./README.md)
  当前工作区内的真实源码（`controller_manager`、`hardware_interface`、`controller_interface`、`transmission_interface`、`joint_limits`）。Use for: 所有类签名、调用链、实时循环行为的唯一事实来源。
- [Official Demos: ros-controls/ros2_control_demos](https://github.com/ros-controls/ros2_control_demos)
  官方维护的端到端示例仓库（含 DiffBot、RRBot、Custom Hardware、Chained Controller 等）。Use for: 在远端真实 ROS 2 设备上运行对照示例与拷贝最小工程模板。
- [Official Library: ros-controls/realtime_tools](https://github.com/ros-controls/realtime_tools)
  ROS 2 Control 依赖的实时工具库（`RealtimeBuffer`、`RealtimePublisher`、`configure_sched_fifo`、`lock_memory`）。Use for: 理解非实时 ROS 回调与实时控制循环之间的无锁数据交换和 Linux RT 调度封装。
- [Design Guide: Linux RT_PREEMPT & Real-Time Configuration](https://control.ros.org/master/doc/ros2_control/controller_manager/doc/userdoc.html)
  官方 ControllerManager 用户文档，详述 `thread_priority`、`cpu_affinity`、`lock_memory`、overrun 处理与 `/etc/security/limits.conf` 配置。Use for: 部署到真实嵌入式 Linux 机器人时配置实时调度。

## Wisdom (Communities)

- [ROS Discourse — ros2_control tag](https://discourse.openrobotics.org/tag/ros2_control)
  ROS 官方论坛的 `ros2_control` 板块，核心维护者常驻。Use for: 架构选型讨论、版本演进背景与疑难问题检索。
- [GitHub Discussions: ros-controls/ros2_control](https://github.com/ros-controls/ros2_control/discussions)
  仓库官方讨论区，聚焦实战问题与控制器/硬件接口设计反馈。Use for: 排查硬件驱动接入或实时性问题时寻求社区经验。
- [Robotics Stack Exchange (ros2_control)](https://robotics.stackexchange.com/questions/tagged/ros2-control)
  高质量问答社区。Use for: 快速检索常见报错、URDF 配置坑点与控制器切换问题。
