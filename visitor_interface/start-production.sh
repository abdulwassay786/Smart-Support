#!/bin/bash

# Production start script for Preact Chat Widget
# Usage: ./start-production.sh [start|stop|restart|status]

PID_FILE="./chat-widget.pid"
LOG_FILE="./production.log"
PORT=8080

start_server() {
    if [ -f "$PID_FILE" ] && kill -0 `cat "$PID_FILE"` 2>/dev/null; then
        echo "Server is already running (PID: `cat $PID_FILE`)"
        exit 1
    fi
    
    echo "Building application..."
    npm run build
    
    if [ $? -eq 0 ]; then
        echo "Starting production server on port $PORT..."
        nohup npm run preview > "$LOG_FILE" 2>&1 &
        echo $! > "$PID_FILE"
        echo "Server started with PID: `cat $PID_FILE`"
        echo "Access your chat widget at:"
        echo "  Local:  http://localhost:$PORT"
        echo ""
        echo "Log file: $LOG_FILE"
        echo "To stop the server: ./start-production.sh stop"
    else
        echo "Build failed!"
        exit 1
    fi
}

stop_server() {
    if [ ! -f "$PID_FILE" ]; then
        echo "No PID file found. Server may not be running."
        exit 1
    fi
    
    PID=`cat "$PID_FILE"`
    if kill -0 $PID 2>/dev/null; then
        echo "Stopping server (PID: $PID)..."
        kill $PID
        rm -f "$PID_FILE"
        echo "Server stopped."
    else
        echo "Server is not running (stale PID file removed)."
        rm -f "$PID_FILE"
    fi
}

server_status() {
    if [ -f "$PID_FILE" ] && kill -0 `cat "$PID_FILE"` 2>/dev/null; then
        PID=`cat "$PID_FILE"`
        echo "Server is running (PID: $PID)"
        echo "Access URL:"
        echo "  Local:  http://localhost:$PORT"
        echo ""
        echo "Recent logs:"
        tail -n 5 "$LOG_FILE" 2>/dev/null || echo "No logs found"
    else
        echo "Server is not running"
        [ -f "$PID_FILE" ] && rm -f "$PID_FILE"
    fi
}

case "$1" in
    start)
        start_server
        ;;
    stop)
        stop_server
        ;;
    restart)
        stop_server
        sleep 2
        start_server
        ;;
    status)
        server_status
        ;;
    *)
        echo "Usage: $0 {start|stop|restart|status}"
        echo ""
        echo "Commands:"
        echo "  start   - Build and start the production server"
        echo "  stop    - Stop the running server"
        echo "  restart - Stop and start the server"
        echo "  status  - Check if server is running"
        echo ""
        echo "Your chat widget will be accessible at:"
        echo "  Local: http://localhost:$PORT"
        exit 1
        ;;
esac
