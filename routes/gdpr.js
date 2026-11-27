import express from 'express';
import User from '../models/User.js';
import SessionLog from '../models/SessionLog.js';
import Report from '../models/Report.js';
import logger from '../utils/logger.js';
import rateLimit from 'express-rate-limit';

const router = express.Router();

// Rate limiter for GDPR requests
const gdprLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // 3 requests per hour
  message: 'Çok fazla talep. Lütfen 1 saat sonra tekrar deneyin.',
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * KVKK/GDPR - Kişisel Verilerin Silinmesi Talebi
 * POST /api/gdpr/delete-my-data
 * 
 * Body: { userId: string, confirmCode: string }
 */
router.post('/delete-my-data', gdprLimiter, async (req, res) => {
  try {
    const { userId, confirmCode } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'Kullanıcı ID gerekli'
      });
    }

    // Basit doğrulama: userId'nin son 4 karakteri confirm code olmalı
    // Production'da email doğrulama veya başka bir yöntem kullanılabilir
    const expectedCode = userId.slice(-4).toUpperCase();
    if (confirmCode !== expectedCode) {
      return res.status(400).json({
        success: false,
        message: 'Doğrulama kodu hatalı'
      });
    }

    // Find user
    const user = await User.findOne({ userId });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Kullanıcı bulunamadı'
      });
    }

    // Delete user data
    await User.deleteOne({ userId });

    // Delete session logs
    await SessionLog.deleteMany({ userId });

    // Anonymize reports (don't delete - needed for moderation history)
    await Report.updateMany(
      { userId },
      { 
        $set: { 
          userId: 'DELETED_USER',
          'reportedBy.ipAddress': 'REDACTED',
          'reportedBy.location': 'REDACTED'
        }
      }
    );

    logger.info({
      type: 'GDPR_DATA_DELETION',
      userId,
      timestamp: new Date().toISOString(),
      deletedData: ['user', 'sessionLogs', 'anonymizedReports']
    });

    res.json({
      success: true,
      message: 'Verileriniz başarıyla silindi',
      deletedData: {
        user: true,
        sessions: true,
        reports: 'anonymized'
      }
    });

  } catch (error) {
    logger.error({
      type: 'GDPR_DELETE_ERROR',
      error: error.message,
      stack: error.stack
    });

    res.status(500).json({
      success: false,
      message: 'Sunucu hatası'
    });
  }
});

/**
 * KVKK/GDPR - Kişisel Verileri Görüntüleme
 * GET /api/gdpr/my-data/:userId
 */
router.get('/my-data/:userId', gdprLimiter, async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findOne({ userId })
      .select('+ipAddress') // Include encrypted IP
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Kullanıcı bulunamadı'
      });
    }

    // Get session history
    const sessions = await SessionLog.find({ userId })
      .sort({ connectedAt: -1 })
      .limit(50)
      .lean();

    // Get reports
    const reports = await Report.find({ userId })
      .select('-__v')
      .lean();

    logger.info({
      type: 'GDPR_DATA_ACCESS',
      userId,
      timestamp: new Date().toISOString()
    });

    res.json({
      success: true,
      data: {
        user: {
          userId: user.userId,
          ipAddress: '***.***.***.' + user.ipAddress.slice(-3), // Partial masking
          ipHash: user.ipHash,
          location: user.location,
          browser: user.browser,
          createdAt: user.createdAt,
          lastSeen: user.lastSeen,
          stats: user.stats,
          banned: user.banned
        },
        sessions: sessions.map(s => ({
          roomId: s.roomId,
          connectedAt: s.connectedAt,
          disconnectedAt: s.disconnectedAt,
          duration: s.duration
        })),
        reports: reports.length
      },
      info: 'Verileriniz KVKK kapsamında görüntülenebilir. Silme talebi için /delete-my-data endpoint\'ini kullanın.'
    });

  } catch (error) {
    logger.error({
      type: 'GDPR_ACCESS_ERROR',
      error: error.message,
      stack: error.stack
    });

    res.status(500).json({
      success: false,
      message: 'Sunucu hatası'
    });
  }
});

/**
 * Get deletion confirmation code
 * POST /api/gdpr/get-deletion-code
 * Body: { userId: string }
 */
router.post('/get-deletion-code', gdprLimiter, async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'Kullanıcı ID gerekli'
      });
    }

    const user = await User.findOne({ userId });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Kullanıcı bulunamadı'
      });
    }

    // Generate confirmation code (last 4 chars of userId)
    const confirmCode = userId.slice(-4).toUpperCase();

    logger.info({
      type: 'GDPR_DELETION_CODE_REQUESTED',
      userId,
      timestamp: new Date().toISOString()
    });

    res.json({
      success: true,
      message: 'Doğrulama kodu hazır',
      confirmCode,
      userId,
      instructions: 'Bu kodu /delete-my-data endpoint\'ine gönderin.'
    });

  } catch (error) {
    logger.error({
      type: 'GDPR_CODE_ERROR',
      error: error.message
    });

    res.status(500).json({
      success: false,
      message: 'Sunucu hatası'
    });
  }
});

export default router;
