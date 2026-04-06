
import { useState, useEffect } from 'react';
import api from '../../services/api';
import { useToast } from '../../hooks/useToast';

const SystemLogs = () => {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const { error } = useToast();

    useEffect(() => {
        const fetchLogs = async () => {
            try {
                const response = await api.get('/admin/system/logs');
                setLogs(response.data.data);
            } catch (err) {
                error('Failed to fetch system logs');
            } finally {
                setLoading(false);
            }
        };
        fetchLogs();
    }, [error]);

    if (loading) return <div className="p-8">Loading...</div>;

    return (
        <div className="p-8">
            <h1 className="text-2xl font-bold mb-8">System Audit Logs</h1>

            <div className="bg-white dark:bg-dark-surface rounded-xl shadow-sm overflow-hidden">
                <table className="w-full text-left font-mono text-sm">
                    <thead className="bg-gray-50 dark:bg-dark-elevated border-b dark:border-dark-border">
                        <tr>
                            <th className="px-6 py-4 font-semibold uppercase">Timestamp</th>
                            <th className="px-6 py-4 font-semibold uppercase">Action</th>
                            <th className="px-6 py-4 font-semibold uppercase">Admin ID</th>
                            <th className="px-6 py-4 font-semibold uppercase">Target</th>
                            <th className="px-6 py-4 font-semibold uppercase text-right">Details</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y dark:divide-dark-border">
                        {logs.length === 0 ? (
                            <tr>
                                <td colSpan="5" className="px-6 py-12 text-center text-gray-500">
                                    No audit logs found.
                                </td>
                            </tr>
                        ) : (
                            logs.map((log) => (
                                <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-dark-elevated transition-colors">
                                    <td className="px-6 py-4 truncate w-48">
                                        {new Date(log.created_at).toLocaleString()}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="bg-primary/10 text-primary px-2 py-1 rounded">
                                            {log.action}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-xs">
                                        {log.admin_id}
                                    </td>
                                    <td className="px-6 py-4">
                                        {log.target_type}: {log.target_id}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <button className="text-orange hover:underline">View JSON</button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default SystemLogs;
