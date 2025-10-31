#!/usr/bin/env python3
"""
XHS CLI 工具 - 供 Electron 应用调用
通过命令行参数和标准输入/输出进行通信
"""
import json
import sys
import os

# 保存原始 stdout 用于输出 JSON
_original_stdout = sys.stdout

# 重定向 stdout 到 stderr，这样 xhs 库的调试信息不会干扰 JSON 输出
# 我们会在最后直接写入原始 stdout
sys.stdout = sys.stderr

# 添加 xhs-lib 目录到路径
script_dir = os.path.dirname(os.path.abspath(__file__))
xhs_lib_path = os.path.join(script_dir, 'xhs-lib')
if os.path.exists(xhs_lib_path):
    sys.path.insert(0, xhs_lib_path)

from xhs import XhsClient
from xhs.help import sign as local_sign


def create_client(cookie):
    """创建 XhsClient 实例"""
    def sign_func(uri, data=None, a1="", web_session=""):
        return local_sign(uri, data, a1=a1)
    
    return XhsClient(cookie=cookie, sign=sign_func)


def publish_image_note(args):
    """发布图文笔记"""
    cookie = args['cookie']
    title = args['title']
    desc = args.get('desc', '')
    files = args['files']
    topics = args.get('topics', [])
    ats = args.get('ats', [])
    post_time = args.get('post_time')
    is_private = args.get('is_private', False)
    
    client = create_client(cookie)
    result = client.create_image_note(
        title=title,
        desc=desc,
        files=files,
        topics=topics,
        ats=ats,
        post_time=post_time,
        is_private=is_private
    )
    
    return {"status": "success", "result": result}


def publish_video_note(args):
    """发布视频笔记"""
    cookie = args['cookie']
    title = args['title']
    desc = args.get('desc', '')
    video_path = args['video_path']
    cover_path = args.get('cover_path')
    topics = args.get('topics', [])
    ats = args.get('ats', [])
    post_time = args.get('post_time')
    is_private = args.get('is_private', False)
    
    client = create_client(cookie)
    result = client.create_video_note(
        title=title,
        desc=desc,
        video_path=video_path,
        cover_path=cover_path,
        topics=topics,
        ats=ats,
        post_time=post_time,
        is_private=is_private
    )
    
    return {"status": "success", "result": result}


def get_user_info(args):
    """获取用户信息"""
    cookie = args['cookie']
    client = create_client(cookie)
    user_info = client.get_self_info()
    return {"status": "success", "user_info": user_info}


def search_topics(args):
    """搜索话题"""
    cookie = args['cookie']
    keyword = args.get('keyword', '')
    client = create_client(cookie)
    topics = client.get_suggest_topic(keyword)
    return {"status": "success", "topics": topics}


def search_users(args):
    """搜索用户"""
    cookie = args['cookie']
    keyword = args.get('keyword', '')
    client = create_client(cookie)
    users = client.get_suggest_ats(keyword)
    return {"status": "success", "users": users}


def get_notes_list(args):
    """获取笔记列表"""
    cookie = args['cookie']
    page = args.get('page', 0)
    tab = args.get('tab', 0)
    client = create_client(cookie)
    notes = client.get_creator_note_list(tab=tab, page=page)
    return {"status": "success", "notes": notes}


def main():
    """主函数：从标准输入读取 JSON，执行命令，输出结果"""
    try:
        # 从标准输入读取 JSON
        input_data = sys.stdin.read()
        if not input_data:
            print(json.dumps({"error": "没有输入数据"}), file=sys.stderr)
            sys.exit(1)
        
        data = json.loads(input_data)
        command = data.get('command')
        args = data.get('args', {})
        
        # 执行对应的命令
        if command == 'publish_image':
            result = publish_image_note(args)
        elif command == 'publish_video':
            result = publish_video_note(args)
        elif command == 'get_user_info':
            result = get_user_info(args)
        elif command == 'search_topics':
            result = search_topics(args)
        elif command == 'search_users':
            result = search_users(args)
        elif command == 'get_notes_list':
            result = get_notes_list(args)
        else:
            result = {"error": f"未知命令: {command}"}
        
        # 输出结果到原始标准输出（确保是纯 JSON）
        output = json.dumps(result, ensure_ascii=False)
        _original_stdout.write(output + '\n')
        _original_stdout.flush()
        
    except Exception as e:
        error_result = {
            "error": str(e),
            "type": type(e).__name__
        }
        print(json.dumps(error_result, ensure_ascii=False), file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()

