import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

function GetTaskEmp() {
  const { id: empId } = useParams();
  const [tasks, setTasks] = useState([]);
  const [employee, setEmployee] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchTasks = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`https://visit.visitguru.in/api/v1/employee/taskGetemp/${empId}`);
        const data = await response.json();

        if (data.success && Array.isArray(data.tasks)) {
          setTasks(data.tasks);
          setEmployee(data.employee || {});
        } else {
          setError('No tasks found or failed to fetch.');
        }
      } catch (err) {
        console.error('Error:', err);
        setError('Server error while fetching tasks.');
      } finally {
        setLoading(false);
      }
    };

    fetchTasks();
  }, [empId]);

  if (loading) return <p>Loading tasks...</p>;
  if (error) return <p style={{ color: 'red' }}>{error}</p>;

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-4">
        Task Details for {employee.firstName} {employee.lastName}
      </h2>

      {tasks.length === 0 ? (
        <p>No tasks found for this employee.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white shadow-md rounded border">
            <thead>
              <tr className="bg-gray-200 text-gray-600 uppercase text-sm leading-normal">
                <th className="py-3 px-6 text-left">#</th>
                <th className="py-3 px-6 text-left">Service Name</th>
                <th className="py-3 px-6 text-left">Customer Name</th>
                <th className="py-3 px-6 text-left">Status</th>
                <th className="py-3 px-6 text-left">Amount</th>
                <th className="py-3 px-6 text-left">Date</th>
              </tr>
            </thead>
            <tbody className="text-gray-700 text-sm font-light">
              {tasks.map((task, index) => (
                <tr key={task._id} className="border-b border-gray-200 hover:bg-gray-100">
                  <td className="py-3 px-6">{index + 1}</td>
                  <td className="py-3 px-6">{task.serviceName || 'N/A'}</td>
                  <td className="py-3 px-6">{task.customerName || 'N/A'}</td>
                  <td className="py-3 px-6">{task.status || 'Pending'}</td>
                  <td className="py-3 px-6">₹{task.price || '0'}</td>
                  <td className="py-3 px-6">{new Date(task.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default GetTaskEmp;
