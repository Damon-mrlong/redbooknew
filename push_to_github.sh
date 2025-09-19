#!/bin/bash

# GitHub推送脚本
# 使用方法：在项目根目录执行 ./push_to_github.sh

echo "🚀 开始推送到GitHub..."

# 检查是否在正确的目录
if [ ! -f "package.json" ]; then
    echo "❌ 错误：请在项目根目录执行此脚本"
    exit 1
fi

# 显示当前Git状态
echo "📋 当前Git状态："
git status

# 显示远程仓库配置
echo "🌐 远程仓库配置："
git remote -v

# 尝试推送
echo "📤 正在推送到GitHub..."
git push -u origin main

# 检查推送结果
if [ $? -eq 0 ]; then
    echo "✅ 推送成功！"
else
    echo "❌ 推送失败，请检查网络连接或GitHub权限"
    echo "💡 可能的解决方案："
    echo "   1. 检查网络连接"
    echo "   2. 确认GitHub仓库已创建"
    echo "   3. 验证推送权限"
    echo "   4. 如果需要认证，请配置GitHub Personal Access Token"
fi

echo "🎉 脚本执行完成"