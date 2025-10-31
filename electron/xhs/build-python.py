#!/usr/bin/env python3
"""
打包 Python 脚本为可执行文件
使用 pyinstaller 打包，确保没有 Python 的用户也能使用
"""
import os
import sys
import subprocess
import shutil
import platform

def check_pyinstaller():
    """检查是否安装了 pyinstaller"""
    try:
        import PyInstaller
        return True
    except ImportError:
        return False

def install_pyinstaller():
    """安装 pyinstaller"""
    print("正在安装 pyinstaller...")
    subprocess.check_call([sys.executable, "-m", "pip", "install", "pyinstaller"])

def build_executable():
    """构建可执行文件"""
    script_dir = os.path.dirname(os.path.abspath(__file__))
    xhs_cli_path = os.path.join(script_dir, 'xhs_cli.py')
    
    if not os.path.exists(xhs_cli_path):
        print(f"错误: 找不到文件 {xhs_cli_path}")
        return False
    
    # 构建目录
    build_dir = os.path.join(script_dir, 'dist')
    work_dir = os.path.join(script_dir, 'build')
    
    # 清理旧的构建文件
    if os.path.exists(build_dir):
        shutil.rmtree(build_dir)
    if os.path.exists(work_dir):
        shutil.rmtree(work_dir)
    
    print("正在打包 Python 脚本...")
    
    # 使用 pyinstaller 打包
    # 排除 Qt 相关包，避免冲突
    cmd = [
        sys.executable, "-m", "PyInstaller",
        "--onefile",
        "--name", "xhs-cli",
        "--hidden-import", "xhs",
        "--hidden-import", "xhs.help",
        "--exclude-module", "PyQt5",
        "--exclude-module", "PyQt6",
        "--exclude-module", "PySide2",
        "--exclude-module", "PySide6",
        "--add-data", f"{os.path.join(script_dir, 'xhs-lib')}{os.pathsep}xhs-lib",
        xhs_cli_path
    ]
    
    try:
        subprocess.check_call(cmd, cwd=script_dir)
        print(f"✓ 打包完成！可执行文件在: {build_dir}")
        
        # 复制到 resources 目录
        resources_dir = os.path.join(os.path.dirname(script_dir), '..', 'resources', 'python')
        os.makedirs(resources_dir, exist_ok=True)
        
        if platform.system() == 'Windows':
            exe_name = 'xhs-cli.exe'
        else:
            exe_name = 'xhs-cli'
        
        src = os.path.join(build_dir, exe_name)
        dst = os.path.join(resources_dir, exe_name)
        
        if os.path.exists(src):
            shutil.copy2(src, dst)
            print(f"✓ 已复制到: {dst}")
            return True
        else:
            print(f"错误: 找不到生成的可执行文件: {src}")
            return False
            
    except subprocess.CalledProcessError as e:
        print(f"打包失败: {e}")
        return False

def main():
    print("=" * 50)
    print("XHS Python 脚本打包工具")
    print("=" * 50)
    
    # 检查并安装 pyinstaller
    if not check_pyinstaller():
        print("pyinstaller 未安装")
        install_pyinstaller()
    
    # 构建可执行文件
    if build_executable():
        print("\n✓ 所有步骤完成！")
    else:
        print("\n✗ 打包失败")
        sys.exit(1)

if __name__ == '__main__':
    main()

