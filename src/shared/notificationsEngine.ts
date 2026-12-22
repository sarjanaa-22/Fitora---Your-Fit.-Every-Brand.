import type {
  BodyMeasurementInput,
  FitFeedbackRecord,
  InAppNotification,
  Product,
  RecommendationRecord,
  SavedProductRecord,
  SupportNotificationRecord,
  WardrobePassportRecord,
} from './types.ts';
import { calculateProfileCompletion } from './sizingEngine.ts';

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function buildRealInAppNotifications(params: {
  userId: string | null | undefined;
  emailVerified: boolean;
  measurements: BodyMeasurementInput;
  measurementUpdatedAt: string | null;
  recommendations: RecommendationRecord[];
  savedProducts: SavedProductRecord[];
  wardrobePassport: WardrobePassportRecord[];
  fitFeedbackHistory: FitFeedbackRecord[];
  liveProducts: Product[];
  shoppingAlerts?: Array<{
    id: string;
    productId: string;
    productName: string;
    platformName: string;
    message: string;
    isRead: boolean;
    createdAt: string;
  }>;
  supportNotifications?: SupportNotificationRecord[];
  readEventKeys: Set<string>;
  nowMs?: number;
}): InAppNotification[] {
  const {
    userId,
    emailVerified,
    measurements,
    measurementUpdatedAt,
    recommendations,
    savedProducts,
    wardrobePassport,
    fitFeedbackHistory,
    liveProducts,
    shoppingAlerts = [],
    supportNotifications = [],
    readEventKeys,
    nowMs = Date.now(),
  } = params;

  if (!userId || !emailVerified) return [];

  const notifications: InAppNotification[] = [];
  const completionPct = calculateProfileCompletion(measurements);

  // 0a. Support Tickets, Replies, Feedback Confirmations, Feature Status & Announcements
  for (const sn of supportNotifications.slice(0, 20)) {
    const eventKey = `support-notif-${sn.id}`;
    const actionLabel =
      sn.category === 'support_reply' || sn.category === 'support_ticket_update'
        ? 'Open Support Ticket'
        : sn.category === 'feature_request_update'
        ? 'View Feature Board'
        : sn.category === 'feedback_confirmation'
        ? 'View Feedback'
        : 'Open Help Centre';
    const severity: InAppNotification['severity'] =
      sn.category === 'support_reply' || sn.category === 'feature_request_update'
        ? 'positive'
        : sn.category === 'support_announcement'
        ? 'action'
        : 'info';

    notifications.push({
      id: `notif-${eventKey}`,
      eventKey,
      category: sn.category,
      title: sn.title,
      message: sn.message,
      actionLabel,
      actionView: sn.actionView || 'notifications',
      createdAt: sn.createdAt || new Date(nowMs).toISOString(),
      severity,
      isRead: sn.isRead || readEventKeys.has(eventKey),
      referenceId: sn.id,
    });
  }

  // 0b. Verified Price Drop Alerts from user's Price Watchlist
  for (const alert of shoppingAlerts.filter((a) => !a.isRead).slice(0, 5)) {
    const eventKey = `price-drop-${alert.id}`;
    notifications.push({
      id: `notif-${eventKey}`,
      eventKey,
      category: 'price_drop_alert',
      title: `Target price reached: ${alert.productName}`,
      message: alert.message,
      actionLabel: 'Open Price Tracker',
      actionView: 'price-tracker',
      createdAt: alert.createdAt || new Date(nowMs).toISOString(),
      severity: 'positive',
      isRead: readEventKeys.has(eventKey),
    });
  }

  // 1. Profile Completion (real missing measurement metrics)
  if (completionPct < 100) {
    const missing: string[] = [];
    if (!measurements.chestCm) missing.push('Chest');
    if (!measurements.waistCm) missing.push('Waist');
    if (!measurements.hipsCm) missing.push('Hips');
    if (!measurements.shoulderCm) missing.push('Shoulder');
    if (!measurements.inseamCm) missing.push('Inseam');
    if (!measurements.heightCm) missing.push('Height');
    if (!measurements.weightKg) missing.push('Weight');

    const eventKey = `profile-completion-${completionPct}-${missing.join(',')}`;
    notifications.push({
      id: `notif-${eventKey}`,
      eventKey,
      category: 'profile_completion',
      title:
        completionPct === 0
          ? 'Complete your body measurement profile'
          : `Fit profile ${completionPct}% complete`,
      message:
        missing.length > 0
          ? `Add ${missing.slice(0, 3).join(', ')}${missing.length > 3 ? ` (+${missing.length - 3} more)` : ''} to unlock calibrated cross-brand confidence.`
          : 'Review your body measurements to improve fit accuracy.',
      actionLabel: completionPct === 0 ? 'Add Measurements' : 'Complete Profile',
      actionView: 'measurements',
      createdAt: measurementUpdatedAt || new Date(nowMs).toISOString(),
      severity: 'action',
      isRead: readEventKeys.has(eventKey),
    });
  }

  // 2. Measurement Update Reminder (only if saved > 90 days ago)
  if (measurementUpdatedAt) {
    const updatedMs = new Date(measurementUpdatedAt).getTime();
    if (Number.isFinite(updatedMs) && nowMs - updatedMs > NINETY_DAYS_MS) {
      const daysAgo = Math.floor((nowMs - updatedMs) / (24 * 60 * 60 * 1000));
      const eventKey = `measurement-stale-${measurementUpdatedAt.slice(0, 10)}`;
      notifications.push({
        id: `notif-${eventKey}`,
        eventKey,
        category: 'measurement_update',
        title: 'Time for a seasonal measurement check',
        message: `Your body measurements were last updated ${daysAgo} days ago. Confirm they are still accurate before your next order.`,
        actionLabel: 'Review Measurements',
        actionView: 'measurements',
        createdAt: measurementUpdatedAt,
        severity: 'action',
        isRead: readEventKeys.has(eventKey),
      });
    }
  }

  // 3. New Recommendation Availability (real trigger: user has core chest/waist saved, 0 pinned recommendations yet)
  if (
    (measurements.chestCm || measurements.waistCm) &&
    recommendations.length === 0
  ) {
    const eventKey = `recommendations-ready-${measurementUpdatedAt || 'active'}`;
    notifications.push({
      id: `notif-${eventKey}`,
      eventKey,
      category: 'recommendation_available',
      title: 'Brand size recommendations are ready',
      message:
        'Your saved measurements match brand size charts. Open Size Recommendations to inspect and pin your brand matches.',
      actionLabel: 'View Recommendations',
      actionView: 'recommendations',
      createdAt: measurementUpdatedAt || new Date(nowMs).toISOString(),
      severity: 'positive',
      isRead: readEventKeys.has(eventKey),
    });
  }

  // 4. Saved Product Live Updates (ONLY when a real connected live feed item matches a saved product)
  if (liveProducts.length > 0 && savedProducts.length > 0) {
    for (const saved of savedProducts) {
      const liveMatch = liveProducts.find(
        (p) => p.id === saved.productId && p.isLivePrice && Boolean(p.lastUpdatedAt)
      );
      if (liveMatch) {
        const eventKey = `saved-live-${liveMatch.id}-${liveMatch.priceDisplay}-${liveMatch.lastUpdatedAt}`;
        notifications.push({
          id: `notif-${eventKey}`,
          eventKey,
          category: 'saved_product_update',
          title: `Live feed update: ${liveMatch.name}`,
          message: `${liveMatch.platformName} currently lists ${liveMatch.priceDisplay} (${liveMatch.availableSizes.length} sizes available).`,
          actionLabel: 'Open Shop Clothes',
          actionView: 'products',
          createdAt: liveMatch.lastUpdatedAt || new Date(nowMs).toISOString(),
          severity: 'info',
          isRead: readEventKeys.has(eventKey),
        });
      }
    }
  }

  // 5. Fit Feedback Reminders (real trigger: saved products older than 7 days with no corresponding fit feedback)
  const unreviewedSaved = savedProducts.filter((sp) => {
    const savedTime = sp.createdAt ? new Date(String(sp.createdAt)).getTime() : NaN;
    const oldEnough = Number.isFinite(savedTime) && nowMs - savedTime >= SEVEN_DAYS_MS;
    if (!oldEnough) return false;
    const hasFeedback = fitFeedbackHistory.some(
      (fb) =>
        fb.brandName.toLowerCase() === sp.brandName.toLowerCase() ||
        (fb.productId && fb.productId === sp.productId)
    );
    const inWardrobe = wardrobePassport.some(
      (wp) => wp.brandName.toLowerCase() === sp.brandName.toLowerCase() && wp.productName === sp.productName
    );
    return !hasFeedback && !inWardrobe;
  });

  if (unreviewedSaved.length > 0) {
    const sample = unreviewedSaved[0];
    const eventKey = `fit-feedback-reminder-${sample.id}`;
    notifications.push({
      id: `notif-${eventKey}`,
      eventKey,
      category: 'fit_feedback_reminder',
      title: `Did you purchase ${sample.brandName}?`,
      message: `Log "${sample.productName}" in Wardrobe Passport with how size ${sample.recommendedSize || 'worn'} fit to calibrate future brand picks.`,
      actionLabel: 'Log Fit Feedback',
      actionView: 'wardrobe',
      createdAt: String(sample.createdAt || new Date(nowMs).toISOString()),
      severity: 'info',
      isRead: readEventKeys.has(eventKey),
    });
  }

  notifications.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return notifications;
}
