import { useEffect, useState } from "react";
import { ref, onValue } from "firebase/database";
import { db } from "./firebase";

function App() {
  const [summary, setSummary] = useState({ active_devices: 0, master_rssi: 0 });
  const [devices, setDevices] = useState({});
  const [logs, setLogs] = useState({});
  
  // NEW: State for Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const logsPerPage = 10;

  useEffect(() => {
    const summaryRef = ref(db, "dashboard/summary");
    onValue(summaryRef, (snapshot) => {
      const data = snapshot.val();
      if (data) setSummary(data);
    });

    const devicesRef = ref(db, "devices");
    onValue(devicesRef, (snapshot) => {
      const data = snapshot.val();
      if (data) setDevices(data);
    });

    const logsRef = ref(db, "logs/critical");
    onValue(logsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) setLogs(data);
    });
  }, []);

  const getStatusColor = (status) => {
    if (status === "ONLINE") return "bg-green-500 animate-pulse";
    if (status === "ALERT") return "bg-red-600 animate-bounce";
    return "bg-gray-400";
  };

  // --- PAGINATION LOGIC ---
  // 1. Convert logs object to an array and reverse it (Newest first)
  const allLogsArray = Object.entries(logs).reverse();
  
  // 2. Calculate the slice of logs to show on THIS page
  const indexOfLastLog = currentPage * logsPerPage;
  const indexOfFirstLog = indexOfLastLog - logsPerPage;
  const currentLogs = allLogsArray.slice(indexOfFirstLog, indexOfLastLog);

  // 3. Calculate total pages
  const totalPages = Math.ceil(allLogsArray.length / logsPerPage);

  // 4. Change page function
  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  return (
    <div className="min-h-screen p-6 font-sans text-gray-800">
      <header className="mb-8 bg-white p-6 rounded-xl shadow-md border-l-4 border-blue-600 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-blue-900">DeepSight Mesh Monitor</h1>
          <p className="text-gray-500 text-sm">SIH 2025 Hardware Integration</p>
        </div>
        <div className="flex gap-6 text-center">
          <div>
            <p className="text-xs text-gray-400 uppercase font-bold">Active Nodes</p>
            <p className="text-3xl font-bold text-blue-600">{summary.active_devices || 0}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase font-bold">Master RSSI</p>
            <p className="text-3xl font-bold text-gray-700">{summary.master_rssi || 0} <span className="text-sm">dBm</span></p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* --- LEFT: DEVICE GRID --- */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            📡 Live Device Status
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.keys(devices).length === 0 ? (
              <p className="text-gray-400 italic">Waiting for devices to join mesh...</p>
            ) : (
              Object.keys(devices).map((deviceName) => {
                const device = devices[deviceName];
                return (
                  <div key={deviceName} className="bg-white p-4 rounded-lg shadow-sm border border-gray-100 flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-lg">{deviceName}</h3>
                      <p className="text-xs text-gray-400">
                        Last Seen: {new Date(device.last_seen_master).toLocaleTimeString()}
                      </p>
                      {device.status === "ALERT" && (
                         <span className="text-xs text-red-600 font-bold mt-1 block">
                           ⚠️ {device.last_alert}
                         </span>
                      )}
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <div className={`w-6 h-6 rounded-full ${getStatusColor(device.status)} shadow-lg border-2 border-white`}></div>
                      <span className="text-[10px] font-bold uppercase tracking-wider">{device.status}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* --- RIGHT: CRITICAL LOGS FEED (PAGINATED) --- */}
        <div className="bg-white p-4 rounded-xl shadow-md h-fit">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-red-600 flex items-center gap-2">
              🚨 Critical Alerts
            </h2>
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded">
              Total: {allLogsArray.length}
            </span>
          </div>
          
          <div className="space-y-3 min-h-[300px]">
            {currentLogs.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">No critical alerts recorded.</p>
            ) : (
              currentLogs.map(([id, log]) => (
                <div key={id} className="border-l-4 border-red-500 bg-red-50 p-3 rounded-r-md">
                  <div className="flex justify-between items-start">
                    <span className="font-bold text-red-800 text-sm">{log.type}</span>
                    <span className="text-[10px] text-red-400">{new Date(log.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <p className="text-sm font-medium text-gray-800 mt-1">{log.message}</p>
                  <div className="mt-2 flex justify-between items-center">
                     <span className="text-xs bg-red-200 text-red-800 px-2 py-0.5 rounded-full">{log.sender}</span>
                     <span className="text-xs text-gray-500">Signal: {log.rssi}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* PAGINATION CONTROLS */}
          {allLogsArray.length > logsPerPage && (
            <div className="flex justify-between items-center mt-4 pt-4 border-t border-gray-100">
              <button 
                onClick={() => paginate(currentPage - 1)} 
                disabled={currentPage === 1}
                className="text-xs font-bold px-3 py-1 bg-gray-100 text-gray-600 rounded hover:bg-gray-200 disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-xs text-gray-400">
                Page {currentPage} of {totalPages}
              </span>
              <button 
                onClick={() => paginate(currentPage + 1)} 
                disabled={currentPage === totalPages}
                className="text-xs font-bold px-3 py-1 bg-blue-50 text-blue-600 rounded hover:bg-blue-100 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

export default App;