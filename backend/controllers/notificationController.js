import Notification from '../models/Notification.js';

// Obtenir toutes les notifications de l'utilisateur connecté
export const getMyNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({ recipient: req.user.id })
            .sort({ createdAt: -1 })
            .limit(50); // Limiter aux 50 dernières

        const unreadCount = await Notification.countDocuments({
            recipient: req.user.id,
            read: false
        });

        res.status(200).json({
            success: true,
            count: notifications.length,
            unreadCount,
            data: notifications
        });
    } catch (error) {
        console.error('Erreur getMyNotifications:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la récupération des notifications'
        });
    }
};

// Marquer une notification comme lue
export const markAsRead = async (req, res) => {
    try {
        const notification = await Notification.findOne({
            _id: req.params.id,
            recipient: req.user.id
        });

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: 'Notification non trouvée'
            });
        }

        notification.read = true;
        await notification.save();

        res.status(200).json({
            success: true,
            data: notification
        });
    } catch (error) {
        console.error('Erreur markAsRead:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la mise à jour de la notification'
        });
    }
};

// Marquer toutes les notifications comme lues
export const markAllAsRead = async (req, res) => {
    try {
        await Notification.updateMany(
            { recipient: req.user.id, read: false },
            { $set: { read: true } }
        );

        res.status(200).json({
            success: true,
            message: 'Toutes les notifications ont été marquées comme lues'
        });
    } catch (error) {
        console.error('Erreur markAllAsRead:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la mise à jour des notifications'
        });
    }
};

// Supprimer une notification
export const deleteNotification = async (req, res) => {
    try {
        const result = await Notification.deleteOne({
            _id: req.params.id,
            recipient: req.user.id
        });

        if (result.deletedCount === 0) {
            return res.status(404).json({
                success: false,
                message: 'Notification non trouvée'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Notification supprimée'
        });
    } catch (error) {
        console.error('Erreur deleteNotification:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la suppression de la notification'
        });
    }
};

// Créer une notification (usage interne ou admin)
export const createNotification = async (req, res) => {
    try {
        const { recipientId, type, title, message, actionUrl, priority, relatedId } = req.body;

        const notification = await Notification.create({
            recipient: recipientId,
            type,
            title,
            message,
            actionUrl,
            priority,
            relatedId
        });

        res.status(201).json({
            success: true,
            data: notification
        });
    } catch (error) {
        console.error('Erreur createNotification:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la création de la notification'
        });
    }
};
