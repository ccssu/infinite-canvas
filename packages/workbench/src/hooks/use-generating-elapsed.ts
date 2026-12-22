import { useEffect, useRef, useState } from "react";
import { formatDuration } from "@workbench/lib/image-utils";

/**
 * 生成中(loading)状态的耗时计时：节点进入 loading 时记下起始时刻，之后每秒刷新一次
 * 已用时长；退出 loading 或卸载时停止并清零。空串表示尚未开始计时。
 */
export function useGeneratingElapsed(loading: boolean) {
    const startedAtRef = useRef<number | null>(null);
    const [elapsed, setElapsed] = useState(0);

    useEffect(() => {
        if (!loading) {
            startedAtRef.current = null;
            setElapsed(0);
            return;
        }
        if (startedAtRef.current === null) startedAtRef.current = Date.now();
        setElapsed(Date.now() - startedAtRef.current);
        const timer = window.setInterval(() => setElapsed(Date.now() - startedAtRef.current!), 1000);
        return () => window.clearInterval(timer);
    }, [loading]);

    return loading && startedAtRef.current !== null ? formatDuration(elapsed) : "";
}
