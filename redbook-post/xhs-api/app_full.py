"""
完整的 xhs API 服务，支持发布图文笔记等功能
支持通过 HTTP API 调用 xhs 的各种功能
"""
import os
import tempfile
import time
from pathlib import Path

from flask import Flask, request, jsonify
from flask_cors import CORS
from gevent import monkey
from werkzeug.utils import secure_filename

from xhs import XhsClient

monkey.patch_all()

app = Flask(__name__)
CORS(app)  # 允许跨域请求

# 配置
UPLOAD_FOLDER = tempfile.mkdtemp(prefix='xhs_upload_')
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp', 'mp4'}

# 全局存储，实际生产环境应该使用数据库或 Redis
clients = {}  # {session_id: XhsClient}


def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def get_client(session_id: str, cookie: str = None):
    """获取或创建 XhsClient 实例"""
    if session_id not in clients:
        if not cookie:
            raise ValueError("需要提供 cookie 来初始化客户端")
        
        # 使用本地签名
        def sign_func(uri, data=None, a1="", web_session=""):
            from xhs.help import sign as local_sign
            return local_sign(uri, data, a1=a1)
        
        clients[session_id] = XhsClient(cookie=cookie, sign=sign_func)
    
    return clients[session_id]


@app.route('/health', methods=['GET'])
def health():
    """健康检查"""
    return jsonify({"status": "ok"})


@app.route('/init', methods=['POST'])
def init_client():
    """初始化客户端
    Request Body:
        {
            "session_id": "your_session_id",
            "cookie": "your_cookie_string"
        }
    """
    try:
        data = request.json
        session_id = data.get('session_id', 'default')
        cookie = data.get('cookie')
        
        if not cookie:
            return jsonify({"error": "cookie 是必需的"}), 400
        
        client = get_client(session_id, cookie)
        
        # 测试连接
        try:
            user_info = client.get_self_info()
            return jsonify({
                "status": "success",
                "session_id": session_id,
                "user_info": user_info
            })
        except Exception as e:
            return jsonify({
                "status": "warning",
                "message": f"客户端已创建，但验证失败: {str(e)}",
                "session_id": session_id
            }), 200
            
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/upload', methods=['POST'])
def upload_file():
    """上传文件（图片或视频）
    Form Data:
        - file: 文件
        - session_id: 会话ID（可选，默认 'default'）
    """
    try:
        if 'file' not in request.files:
            return jsonify({"error": "没有上传文件"}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({"error": "文件名为空"}), 400
        
        if not allowed_file(file.filename):
            return jsonify({"error": f"不支持的文件类型，支持: {', '.join(ALLOWED_EXTENSIONS)}"}), 400
        
        session_id = request.form.get('session_id', 'default')
        
        # 保存文件到临时目录
        filename = secure_filename(file.filename)
        filepath = os.path.join(UPLOAD_FOLDER, f"{session_id}_{int(time.time())}_{filename}")
        file.save(filepath)
        
        return jsonify({
            "status": "success",
            "filepath": filepath,
            "filename": filename
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/publish/image', methods=['POST'])
def publish_image_note():
    """发布图文笔记
    Request Body:
        {
            "session_id": "your_session_id",
            "title": "笔记标题",
            "desc": "笔记内容描述",
            "files": ["/path/to/image1.jpg", "/path/to/image2.jpg"],
            "topics": [  // 可选
                {
                    "id": "topic_id",
                    "name": "话题名称",
                    "type": "topic",
                    "link": "话题链接"
                }
            ],
            "ats": [  // 可选
                {
                    "nickname": "用户名",
                    "user_id": "user_id",
                    "name": "用户名"
                }
            ],
            "post_time": "2024-01-01 12:00:00",  // 可选，定时发布
            "is_private": false  // 可选，是否私密
        }
    """
    try:
        data = request.json
        session_id = data.get('session_id', 'default')
        
        if session_id not in clients:
            return jsonify({"error": "请先初始化客户端（调用 /init）"}), 400
        
        client = clients[session_id]
        
        title = data.get('title')
        desc = data.get('desc', '')
        files = data.get('files', [])
        topics = data.get('topics', [])
        ats = data.get('ats', [])
        post_time = data.get('post_time')
        is_private = data.get('is_private', False)
        
        if not title:
            return jsonify({"error": "title 是必需的"}), 400
        
        if not files:
            return jsonify({"error": "files 是必需的"}), 400
        
        # 验证文件是否存在
        # 支持两种路径格式：
        # 1. 服务器上的绝对路径：/app/uploads/xxx.jpg
        # 2. 相对于上传目录的路径：xxx.jpg（会被转换为 /app/uploads/xxx.jpg）
        valid_files = []
        for file_path in files:
            # 如果是相对路径，尝试在上传目录中查找
            if not os.path.isabs(file_path):
                file_path = os.path.join(UPLOAD_FOLDER, file_path)
            
            if os.path.exists(file_path):
                valid_files.append(file_path)
            else:
                return jsonify({"error": f"文件不存在: {file_path}"}), 400
        
        # 发布笔记
        result = client.create_image_note(
            title=title,
            desc=desc,
            files=valid_files,
            topics=topics,
            ats=ats,
            post_time=post_time,
            is_private=is_private
        )
        
        return jsonify({
            "status": "success",
            "result": result
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/publish/video', methods=['POST'])
def publish_video_note():
    """发布视频笔记
    Request Body:
        {
            "session_id": "your_session_id",
            "title": "视频标题",
            "desc": "视频描述",
            "video_path": "/path/to/video.mp4",
            "cover_path": "/path/to/cover.jpg",  // 可选
            "topics": [],  // 可选
            "ats": [],  // 可选
            "post_time": "2024-01-01 12:00:00",  // 可选
            "is_private": false  // 可选
        }
    """
    try:
        data = request.json
        session_id = data.get('session_id', 'default')
        
        if session_id not in clients:
            return jsonify({"error": "请先初始化客户端（调用 /init）"}), 400
        
        client = clients[session_id]
        
        title = data.get('title')
        desc = data.get('desc', '')
        video_path = data.get('video_path')
        cover_path = data.get('cover_path')
        topics = data.get('topics', [])
        ats = data.get('ats', [])
        post_time = data.get('post_time')
        is_private = data.get('is_private', False)
        
        if not title:
            return jsonify({"error": "title 是必需的"}), 400
        
        if not video_path or not os.path.exists(video_path):
            return jsonify({"error": "video_path 是必需的且文件必须存在"}), 400
        
        if cover_path and not os.path.exists(cover_path):
            return jsonify({"error": f"封面文件不存在: {cover_path}"}), 400
        
        # 发布视频笔记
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
        
        return jsonify({
            "status": "success",
            "result": result
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/suggest/topic', methods=['POST'])
def suggest_topic():
    """搜索话题建议
    Request Body:
        {
            "session_id": "your_session_id",
            "keyword": "搜索关键词"
        }
    """
    try:
        data = request.json
        session_id = data.get('session_id', 'default')
        keyword = data.get('keyword', '')
        
        if session_id not in clients:
            return jsonify({"error": "请先初始化客户端（调用 /init）"}), 400
        
        client = clients[session_id]
        topics = client.get_suggest_topic(keyword)
        
        return jsonify({
            "status": "success",
            "topics": topics
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/suggest/user', methods=['POST'])
def suggest_user():
    """搜索用户建议（用于@用户）
    Request Body:
        {
            "session_id": "your_session_id",
            "keyword": "搜索关键词"
        }
    """
    try:
        data = request.json
        session_id = data.get('session_id', 'default')
        keyword = data.get('keyword', '')
        
        if session_id not in clients:
            return jsonify({"error": "请先初始化客户端（调用 /init）"}), 400
        
        client = clients[session_id]
        users = client.get_suggest_ats(keyword)
        
        return jsonify({
            "status": "success",
            "users": users
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/user/info', methods=['POST'])
def get_user_info():
    """获取当前登录用户信息
    Request Body:
        {
            "session_id": "your_session_id"
        }
    """
    try:
        data = request.json or {}
        session_id = data.get('session_id', 'default')
        
        if session_id not in clients:
            return jsonify({"error": "请先初始化客户端（调用 /init）"}), 400
        
        client = clients[session_id]
        user_info = client.get_self_info()
        
        return jsonify({
            "status": "success",
            "user_info": user_info
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/notes/list', methods=['POST'])
def get_notes_list():
    """获取已发布的笔记列表
    Request Body:
        {
            "session_id": "your_session_id",
            "page": 0,  // 可选
            "tab": 0    // 可选
        }
    """
    try:
        data = request.json or {}
        session_id = data.get('session_id', 'default')
        page = data.get('page', 0)
        tab = data.get('tab', 0)
        
        if session_id not in clients:
            return jsonify({"error": "请先初始化客户端（调用 /init）"}), 400
        
        client = clients[session_id]
        notes = client.get_creator_note_list(tab=tab, page=page)
        
        return jsonify({
            "status": "success",
            "notes": notes
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == '__main__':
    # 确保上传目录存在
    os.makedirs(UPLOAD_FOLDER, exist_ok=True)
    print(f"上传目录: {UPLOAD_FOLDER}")
    print(f"服务启动在: http://0.0.0.0:5005")
    app.run(host="0.0.0.0", port=5005, debug=True)

