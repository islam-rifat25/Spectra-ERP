import { ipcMain } from "electron";
import os from "os";
import { getDb } from "../db/database";

ipcMain.handle("system:getStatus", async () => {
  const db = getDb();

  return {
    uptime: os.uptime(),
    memory: os.totalmem(),
    freeMemory: os.freemem(),
    dbStatus: db.prepare("SELECT 1").all().length
      ? "Connected"
      : "Disconnected"
  };
});