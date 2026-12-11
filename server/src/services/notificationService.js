import { Notification } from '../models/Notification.js';

let ioInstance = null;

export function setSocketServer(io) {
  ioInstance = io;
}

export async function createNotification({ recipient, type, title, message, relatedDonation = null }) {
  if (!recipient) return null;
  const notification = await Notification.create({
    recipient,
    type,
    title,
    message,
    relatedDonation,
  });

  if (ioInstance) {
    ioInstance.to(`user:${recipient.toString()}`).emit('notification:new', {
      id: notification._id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      relatedDonation: notification.relatedDonation,
      isRead: notification.isRead,
      createdAt: notification.createdAt,
    });
  }

  return notification;
}
