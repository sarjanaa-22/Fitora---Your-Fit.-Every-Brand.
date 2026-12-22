import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AdminSupportAnalyticsBundle,
  BugReportDeviceMetadata,
  BugReportRecord,
  BugReportStatus,
  CustomerFeedbackCategory,
  CustomerFeedbackRecord,
  FeatureRequestCategory,
  FeatureRequestRecord,
  FeatureRequestStatus,
  InAppNotification,
  SupportAttachmentRecord,
  SupportMessageRecord,
  SupportNotificationCategory,
  SupportNotificationRecord,
  SupportTicketCategory,
  SupportTicketPriority,
  SupportTicketRecord,
  SupportTicketStatus,
} from '../src/shared/types.ts';

export const SUPPORT_TICKET_CATEGORIES: SupportTicketCategory[] = [
  'Account & Login',
  'Measurement Profile',
  'Size Recommendation',
  'Brand & Size Chart',
  'Product & Shopping',
  'AI Stylist',
  'Wishlist & Saved Items',
  'Payment or Retailer Redirect',
  'Technical Issue',
  'Other',
];

export const SUPPORT_TICKET_PRIORITIES: SupportTicketPriority[] = [
  'Low',
  'Medium',
  'High',
  'Urgent',
];

export const SUPPORT_TICKET_STATUSES: SupportTicketStatus[] = [
  'Open',
  'In Progress',
  'Waiting for User',
  'Resolved',
  'Closed',
];

export const CUSTOMER_FEEDBACK_CATEGORIES: CustomerFeedbackCategory[] = [
  'Overall Experience',
  'Size Recommendation Accuracy',
  'AI Stylist Usefulness',
  'Product Discovery',
  'Shopping Experience',
  'Website Usability',
];

export const FEATURE_REQUEST_CATEGORIES: FeatureRequestCategory[] = [
  'Size & Fit Intelligence',
  'Brand & Size Charts',
  'AI Personal Stylist',
  'Smart Shopping & Deals',
  'Wardrobe & Collections',
  'Account & Accessibility',
  'Other',
];

export const FEATURE_REQUEST_STATUSES: FeatureRequestStatus[] = [
  'Submitted',
  'Under Review',
  'Planned',
  'In Development',
  'Released',
  'Not Planned',
];

export const BUG_REPORT_STATUSES: BugReportStatus[] = [
  'Open',
  'Investigating',
  'Fixed',
  'Closed',
];

const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
export const MAX_SUPPORT_ATTACHMENT_BYTES = 350 * 1024; // 350 KB raw binary ceiling (~470 KB base64)

const ALLOWED_NOTIFICATION_VIEWS = new Set<InAppNotification['actionView']>([
  'measurements',
  'measurement-history',
  'recommendations',
  'products',
  'wardrobe',
  'dashboard',
  'price-tracker',
  'support-tickets',
  'feedback',
  'feature-requests',
  'bug-reports',
  'help',
  'notifications',
]);

export function normalizeFeatureTitle(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);
}

export function generateTicketCode(): string {
  const tsPart = Date.now().toString(36).toUpperCase().slice(-5);
  const randPart = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `FT-${tsPart}-${randPart}`;
}

export interface ValidatedAttachmentInput {
  fileName: string;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  byteSize: number;
  dataUrl: string;
}

export function validateSafeImageAttachment(raw: unknown): {
  valid: boolean;
  attachment?: ValidatedAttachmentInput;
  error?: string;
} {
  if (raw === null || raw === undefined) {
    return { valid: true };
  }
  if (typeof raw !== 'object') {
    return { valid: false, error: 'Invalid attachment format.' };
  }
  const obj = raw as Record<string, unknown>;
  const rawName = typeof obj.fileName === 'string' ? obj.fileName.trim() : 'screenshot';
  const safeFileName = rawName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 140) || 'screenshot.png';
  const rawMime = typeof obj.mimeType === 'string' ? obj.mimeType.trim().toLowerCase() : '';
  const dataUrl = typeof obj.dataUrl === 'string' ? obj.dataUrl.trim() : '';

  if (!ALLOWED_IMAGE_MIME_TYPES.has(rawMime)) {
    return {
      valid: false,
      error: 'Only PNG, JPEG, or WebP screenshots are accepted. SVG, HTML, and executable files are blocked.',
    };
  }

  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match || match[1].toLowerCase() !== rawMime) {
    return {
      valid: false,
      error: 'Attachment content failed safe image format verification.',
    };
  }

  const base64Body = match[2];
  let byteSize = 0;
  try {
    const buf = Buffer.from(base64Body, 'base64');
    byteSize = buf.byteLength;
    if (byteSize <= 0 || byteSize > MAX_SUPPORT_ATTACHMENT_BYTES) {
      return {
        valid: false,
        error: `Image attachment must be under ${Math.round(MAX_SUPPORT_ATTACHMENT_BYTES / 1024)} KB.`,
      };
    }
    // Verify binary magic bytes match declared MIME type
    if (rawMime === 'image/png') {
      if (buf.length < 8 || buf[0] !== 0x89 || buf[1] !== 0x50 || buf[2] !== 0x4e || buf[3] !== 0x47) {
        return { valid: false, error: 'PNG file signature mismatch.' };
      }
    } else if (rawMime === 'image/jpeg') {
      if (buf.length < 3 || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) {
        return { valid: false, error: 'JPEG file signature mismatch.' };
      }
    } else if (rawMime === 'image/webp') {
      if (
        buf.length < 12 ||
        buf.toString('ascii', 0, 4) !== 'RIFF' ||
        buf.toString('ascii', 8, 12) !== 'WEBP'
      ) {
        return { valid: false, error: 'WebP file signature mismatch.' };
      }
    }
  } catch {
    return { valid: false, error: 'Unable to decode image attachment.' };
  }

  return {
    valid: true,
    attachment: {
      fileName: safeFileName,
      mimeType: rawMime as ValidatedAttachmentInput['mimeType'],
      byteSize,
      dataUrl,
    },
  };
}

export function sanitizeDeviceMetadata(
  raw: unknown,
  consented: boolean
): BugReportDeviceMetadata {
  if (!consented || !raw || typeof raw !== 'object') {
    return {};
  }
  const obj = raw as Record<string, unknown>;
  const cleanStr = (v: unknown, max = 48): string | undefined => {
    if (typeof v !== 'string') return undefined;
    const trimmed = v.replace(/[\r\n\t<>]/g, '').trim().slice(0, max);
    return trimmed || undefined;
  };
  const viewportRaw = cleanStr(obj.viewport, 24);
  const viewport = viewportRaw && /^\d{2,5}x\d{2,5}$/.test(viewportRaw) ? viewportRaw : undefined;

  return {
    browserFamily: cleanStr(obj.browserFamily, 40),
    osFamily: cleanStr(obj.osFamily, 40),
    viewport,
    locale: cleanStr(obj.locale, 24),
  };
}

function isMissingTableError(err: unknown): boolean {
  const msg =
    err && typeof err === 'object' && 'message' in err && typeof (err as { message: unknown }).message === 'string'
      ? (err as { message: string }).message.toLowerCase()
      : '';
  return msg.includes('does not exist') || msg.includes('schema cache');
}

function mapAttachmentRow(row: Record<string, unknown>): SupportAttachmentRecord {
  return {
    id: String(row.id || ''),
    ticketId: typeof row.ticket_id === 'string' ? row.ticket_id : null,
    bugReportId: typeof row.bug_report_id === 'string' ? row.bug_report_id : null,
    userId: String(row.user_id || ''),
    fileName: String(row.file_name || 'screenshot'),
    mimeType:
      row.mime_type === 'image/jpeg' || row.mime_type === 'image/webp' ? row.mime_type : 'image/png',
    byteSize: Number(row.byte_size || 0),
    dataUrl: String(row.data_url || ''),
    createdAt: String(row.created_at || ''),
  };
}

function mapMessageRow(row: Record<string, unknown>): SupportMessageRecord {
  return {
    id: String(row.id || ''),
    ticketId: String(row.ticket_id || ''),
    senderId: typeof row.sender_id === 'string' ? row.sender_id : null,
    senderRole: row.sender_role === 'admin' ? 'admin' : 'user',
    senderLabel: String(row.sender_label || (row.sender_role === 'admin' ? 'FITORA Support' : 'Member')),
    message: String(row.message || ''),
    createdAt: String(row.created_at || ''),
  };
}

function mapTicketRow(
  row: Record<string, unknown>,
  messagesByTicket: Map<string, SupportMessageRecord[]>,
  attachmentsByTicket: Map<string, SupportAttachmentRecord[]>
): SupportTicketRecord {
  const id = String(row.id || '');
  return {
    id,
    ticketCode: String(row.ticket_code || `FT-${id.slice(0, 6).toUpperCase()}`),
    userId: String(row.user_id || ''),
    userEmail: String(row.user_email || ''),
    subject: String(row.subject || ''),
    category: (SUPPORT_TICKET_CATEGORIES.includes(row.category as SupportTicketCategory)
      ? row.category
      : 'Other') as SupportTicketCategory,
    description: String(row.description || ''),
    priority: (SUPPORT_TICKET_PRIORITIES.includes(row.priority as SupportTicketPriority)
      ? row.priority
      : 'Medium') as SupportTicketPriority,
    status: (SUPPORT_TICKET_STATUSES.includes(row.status as SupportTicketStatus)
      ? row.status
      : 'Open') as SupportTicketStatus,
    assignedTo: typeof row.assigned_to === 'string' ? row.assigned_to : null,
    assignedEmail: typeof row.assigned_email === 'string' ? row.assigned_email : '',
    firstResponseAt: typeof row.first_response_at === 'string' ? row.first_response_at : null,
    resolvedAt: typeof row.resolved_at === 'string' ? row.resolved_at : null,
    createdAt: String(row.created_at || ''),
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : undefined,
    messages: messagesByTicket.get(id) || [],
    attachments: attachmentsByTicket.get(id) || [],
  };
}

export async function createSupportNotification(
  dbClient: SupabaseClient | null,
  params: {
    userId: string;
    category: SupportNotificationCategory;
    title: string;
    message: string;
    actionView?: InAppNotification['actionView'];
    referenceId?: string;
  }
): Promise<boolean> {
  if (!dbClient || !params.userId) return false;
  const safeView =
    params.actionView && ALLOWED_NOTIFICATION_VIEWS.has(params.actionView)
      ? params.actionView
      : 'notifications';
  try {
    const { error } = await dbClient.from('support_notifications').insert({
      user_id: params.userId,
      category: params.category,
      title: params.title.trim().slice(0, 140),
      message: params.message.trim().slice(0, 400),
      action_view: safeView,
      reference_id: (params.referenceId || '').slice(0, 120),
      is_read: false,
    });
    return !error;
  } catch {
    return false;
  }
}

export async function listUserSupportTickets(
  scopedClient: SupabaseClient,
  userId: string
): Promise<{ tickets: SupportTicketRecord[]; tablePending: boolean }> {
  const { data: ticketRows, error } = await scopedClient
    .from('support_tickets')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(60);

  if (error) {
    if (isMissingTableError(error)) {
      return { tickets: [], tablePending: true };
    }
    throw new Error(error.message);
  }

  const rows = (ticketRows || []) as Array<Record<string, unknown>>;
  if (rows.length === 0) {
    return { tickets: [], tablePending: false };
  }

  const ticketIds = rows.map((r) => String(r.id));
  const [msgRes, attRes] = await Promise.all([
    scopedClient
      .from('support_messages')
      .select('*')
      .in('ticket_id', ticketIds)
      .order('created_at', { ascending: true }),
    scopedClient
      .from('support_attachments')
      .select('*')
      .in('ticket_id', ticketIds)
      .order('created_at', { ascending: true }),
  ]);

  const messagesByTicket = new Map<string, SupportMessageRecord[]>();
  for (const raw of (msgRes.data || []) as Array<Record<string, unknown>>) {
    const mapped = mapMessageRow(raw);
    const list = messagesByTicket.get(mapped.ticketId) || [];
    list.push(mapped);
    messagesByTicket.set(mapped.ticketId, list);
  }

  const attachmentsByTicket = new Map<string, SupportAttachmentRecord[]>();
  for (const raw of (attRes.data || []) as Array<Record<string, unknown>>) {
    const mapped = mapAttachmentRow(raw);
    if (!mapped.ticketId) continue;
    const list = attachmentsByTicket.get(mapped.ticketId) || [];
    list.push(mapped);
    attachmentsByTicket.set(mapped.ticketId, list);
  }

  return {
    tickets: rows.map((r) => mapTicketRow(r, messagesByTicket, attachmentsByTicket)),
    tablePending: false,
  };
}

export async function createUserSupportTicket(
  scopedClient: SupabaseClient,
  params: {
    userId: string;
    userEmail: string;
    subject: string;
    category: SupportTicketCategory;
    description: string;
    priority: SupportTicketPriority;
    attachment?: ValidatedAttachmentInput;
  }
): Promise<SupportTicketRecord> {
  const ticketCode = generateTicketCode();
  const { data: created, error } = await scopedClient
    .from('support_tickets')
    .insert({
      ticket_code: ticketCode,
      user_id: params.userId,
      user_email: params.userEmail.slice(0, 160),
      subject: params.subject,
      category: params.category,
      description: params.description,
      priority: params.priority,
      status: 'Open',
    })
    .select('*')
    .single();

  if (error || !created) {
    throw new Error(error?.message || 'Unable to create support ticket.');
  }

  const ticketId = String(created.id);
  const attachments: SupportAttachmentRecord[] = [];
  if (params.attachment) {
    const { data: attRow, error: attErr } = await scopedClient
      .from('support_attachments')
      .insert({
        ticket_id: ticketId,
        user_id: params.userId,
        file_name: params.attachment.fileName,
        mime_type: params.attachment.mimeType,
        byte_size: params.attachment.byteSize,
        data_url: params.attachment.dataUrl,
      })
      .select('*')
      .single();
    if (!attErr && attRow) {
      attachments.push(mapAttachmentRow(attRow as Record<string, unknown>));
    }
  }

  await createSupportNotification(scopedClient, {
    userId: params.userId,
    category: 'support_ticket_update',
    title: `Support ticket ${ticketCode} opened`,
    message: `Your "${params.subject.slice(0, 80)}" request (${params.priority} priority) was recorded in ${params.category}.`,
    actionView: 'support-tickets',
    referenceId: ticketId,
  });

  return mapTicketRow(
    created as Record<string, unknown>,
    new Map(),
    new Map([[ticketId, attachments]])
  );
}

export async function postUserTicketReply(
  scopedClient: SupabaseClient,
  params: {
    userId: string;
    userLabel: string;
    ticketId: string;
    message: string;
  }
): Promise<SupportMessageRecord> {
  const { data: ticket, error: ticketErr } = await scopedClient
    .from('support_tickets')
    .select('id, user_id, status')
    .eq('id', params.ticketId)
    .eq('user_id', params.userId)
    .maybeSingle();

  if (ticketErr || !ticket) {
    throw new Error('Support ticket not found or access denied.');
  }
  if (ticket.status === 'Closed') {
    throw new Error('This ticket is Closed. Please open a new support ticket if you still need help.');
  }

  const { data: inserted, error } = await scopedClient
    .from('support_messages')
    .insert({
      ticket_id: params.ticketId,
      sender_id: params.userId,
      sender_role: 'user',
      sender_label: params.userLabel.slice(0, 80) || 'Member',
      message: params.message,
    })
    .select('*')
    .single();

  if (error || !inserted) {
    throw new Error(error?.message || 'Unable to post ticket reply.');
  }

  return mapMessageRow(inserted as Record<string, unknown>);
}

export async function listUserFeedback(
  scopedClient: SupabaseClient,
  userId: string
): Promise<{ feedback: CustomerFeedbackRecord[]; tablePending: boolean }> {
  const { data, error } = await scopedClient
    .from('customer_feedback')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    if (isMissingTableError(error)) {
      return { feedback: [], tablePending: true };
    }
    throw new Error(error.message);
  }

  return {
    feedback: ((data || []) as Array<Record<string, unknown>>).map((row) => ({
      id: String(row.id || ''),
      userId: String(row.user_id || ''),
      category: row.category as CustomerFeedbackCategory,
      rating: Number(row.rating || 5),
      writtenFeedback: String(row.written_feedback || ''),
      suggestions: String(row.suggestions || ''),
      createdAt: String(row.created_at || ''),
    })),
    tablePending: false,
  };
}

export async function submitUserFeedback(
  scopedClient: SupabaseClient,
  params: {
    userId: string;
    category: CustomerFeedbackCategory;
    rating: number;
    writtenFeedback: string;
    suggestions: string;
  }
): Promise<CustomerFeedbackRecord> {
  const { data, error } = await scopedClient
    .from('customer_feedback')
    .insert({
      user_id: params.userId,
      category: params.category,
      rating: params.rating,
      written_feedback: params.writtenFeedback,
      suggestions: params.suggestions,
    })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Unable to save feedback.');
  }

  await createSupportNotification(scopedClient, {
    userId: params.userId,
    category: 'feedback_confirmation',
    title: `Thank you for rating ${params.category}`,
    message: `Your ${params.rating}/5 rating and written feedback were saved for our product team.`,
    actionView: 'feedback',
    referenceId: String(data.id),
  });

  return {
    id: String(data.id),
    userId: String(data.user_id),
    category: data.category as CustomerFeedbackCategory,
    rating: Number(data.rating),
    writtenFeedback: String(data.written_feedback),
    suggestions: String(data.suggestions || ''),
    createdAt: String(data.created_at),
  };
}

export async function listFeatureRequestsForUser(
  scopedClient: SupabaseClient,
  userId: string
): Promise<{ requests: FeatureRequestRecord[]; tablePending: boolean }> {
  const { data, error } = await scopedClient
    .from('feature_requests')
    .select('*')
    .order('vote_count', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    if (isMissingTableError(error)) {
      return { requests: [], tablePending: true };
    }
    throw new Error(error.message);
  }

  const { data: voteRows } = await scopedClient
    .from('feature_request_votes')
    .select('request_id')
    .eq('user_id', userId);

  const votedSet = new Set(
    ((voteRows || []) as Array<{ request_id?: unknown }>).map((v) => String(v.request_id || ''))
  );

  return {
    requests: ((data || []) as Array<Record<string, unknown>>).map((row) => {
      const id = String(row.id || '');
      return {
        id,
        userId: String(row.user_id || ''),
        title: String(row.title || ''),
        normalizedTitle: typeof row.normalized_title === 'string' ? row.normalized_title : undefined,
        problemStatement: String(row.problem_statement || ''),
        category: (FEATURE_REQUEST_CATEGORIES.includes(row.category as FeatureRequestCategory)
          ? row.category
          : 'Other') as FeatureRequestCategory,
        status: (FEATURE_REQUEST_STATUSES.includes(row.status as FeatureRequestStatus)
          ? row.status
          : 'Submitted') as FeatureRequestStatus,
        isPublic: row.is_public !== false,
        voteCount: Number(row.vote_count || 0),
        hasVoted: votedSet.has(id),
        adminNotes: typeof row.admin_notes === 'string' ? row.admin_notes : '',
        createdAt: String(row.created_at || ''),
        updatedAt: typeof row.updated_at === 'string' ? row.updated_at : undefined,
      };
    }),
    tablePending: false,
  };
}

export async function createFeatureRequestForUser(
  scopedClient: SupabaseClient,
  adminClient: SupabaseClient | null,
  params: {
    userId: string;
    title: string;
    problemStatement: string;
    category: FeatureRequestCategory;
  }
): Promise<{ request?: FeatureRequestRecord; duplicateId?: string; error?: string }> {
  const normalizedTitle = normalizeFeatureTitle(params.title);
  if (normalizedTitle.length < 4) {
    return { error: 'Feature title must include at least 4 alphanumeric characters.' };
  }

  const checkClient = adminClient || scopedClient;

  // Duplicate prevention across existing suggestions
  const { data: existingDup } = await checkClient
    .from('feature_requests')
    .select('id, title')
    .eq('normalized_title', normalizedTitle)
    .maybeSingle();
  if (existingDup) {
    return {
      duplicateId: String(existingDup.id),
      error: `A very similar feature suggestion ("${existingDup.title}") already exists. Please upvote it instead.`,
    };
  }

  // Per-user anti-spam guard: max 5 suggestions per 24h
  const since24h = new Date(Date.now() - 86_400_000).toISOString();
  const { count: recentCount } = await scopedClient
    .from('feature_requests')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', params.userId)
    .gte('created_at', since24h);
  if (typeof recentCount === 'number' && recentCount >= 5) {
    return {
      error: 'Daily feature suggestion limit reached (5 per 24 hours). You can still vote on existing ideas.',
    };
  }

  const { data: inserted, error } = await scopedClient
    .from('feature_requests')
    .insert({
      user_id: params.userId,
      title: params.title,
      normalized_title: normalizedTitle,
      problem_statement: params.problemStatement,
      category: params.category,
      status: 'Submitted',
      is_public: true,
      vote_count: 0,
    })
    .select('*')
    .single();

  if (error) {
    if (error.message.toLowerCase().includes('unique') || error.code === '23505') {
      return { error: 'A matching feature request already exists. Please upvote the existing request.' };
    }
    throw new Error(error.message);
  }

  // Auto-upvote the user's own suggestion once via feature_request_votes
  await scopedClient
    .from('feature_request_votes')
    .insert({ request_id: inserted.id, user_id: params.userId });

  return {
    request: {
      id: String(inserted.id),
      userId: String(inserted.user_id),
      title: String(inserted.title),
      normalizedTitle,
      problemStatement: String(inserted.problem_statement),
      category: inserted.category as FeatureRequestCategory,
      status: inserted.status as FeatureRequestStatus,
      isPublic: true,
      voteCount: 1,
      hasVoted: true,
      adminNotes: '',
      createdAt: String(inserted.created_at),
      updatedAt: typeof inserted.updated_at === 'string' ? inserted.updated_at : undefined,
    },
  };
}

export async function toggleFeatureRequestVoteForUser(
  scopedClient: SupabaseClient,
  params: { userId: string; requestId: string }
): Promise<{ voted: boolean; voteCount: number }> {
  const { data: existing } = await scopedClient
    .from('feature_request_votes')
    .select('id')
    .eq('request_id', params.requestId)
    .eq('user_id', params.userId)
    .maybeSingle();

  let voted = false;
  if (existing) {
    const { error } = await scopedClient
      .from('feature_request_votes')
      .delete()
      .eq('request_id', params.requestId)
      .eq('user_id', params.userId);
    if (error) throw new Error(error.message);
    voted = false;
  } else {
    const { error } = await scopedClient
      .from('feature_request_votes')
      .insert({ request_id: params.requestId, user_id: params.userId });
    if (error) throw new Error(error.message);
    voted = true;
  }

  const { data: reqRow } = await scopedClient
    .from('feature_requests')
    .select('vote_count')
    .eq('id', params.requestId)
    .maybeSingle();

  return {
    voted,
    voteCount: Number(reqRow?.vote_count ?? 0),
  };
}

export async function listUserBugReports(
  scopedClient: SupabaseClient,
  userId: string
): Promise<{ reports: BugReportRecord[]; tablePending: boolean }> {
  const { data, error } = await scopedClient
    .from('bug_reports')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    if (isMissingTableError(error)) {
      return { reports: [], tablePending: true };
    }
    throw new Error(error.message);
  }

  const rows = (data || []) as Array<Record<string, unknown>>;
  if (rows.length === 0) return { reports: [], tablePending: false };

  const ids = rows.map((r) => String(r.id));
  const { data: attRows } = await scopedClient
    .from('support_attachments')
    .select('*')
    .in('bug_report_id', ids);

  const attMap = new Map<string, SupportAttachmentRecord[]>();
  for (const raw of (attRows || []) as Array<Record<string, unknown>>) {
    const mapped = mapAttachmentRow(raw);
    if (!mapped.bugReportId) continue;
    const list = attMap.get(mapped.bugReportId) || [];
    list.push(mapped);
    attMap.set(mapped.bugReportId, list);
  }

  return {
    reports: rows.map((row) => ({
      id: String(row.id || ''),
      userId: String(row.user_id || ''),
      title: String(row.title || ''),
      description: String(row.description || ''),
      affectedPage: String(row.affected_page || ''),
      deviceInfo:
        row.device_info_json && typeof row.device_info_json === 'object'
          ? (row.device_info_json as BugReportDeviceMetadata)
          : {},
      deviceConsented: Boolean(row.device_consented),
      status: (BUG_REPORT_STATUSES.includes(row.status as BugReportStatus)
        ? row.status
        : 'Open') as BugReportStatus,
      adminNotes: typeof row.admin_notes === 'string' ? row.admin_notes : '',
      createdAt: String(row.created_at || ''),
      updatedAt: typeof row.updated_at === 'string' ? row.updated_at : undefined,
      attachments: attMap.get(String(row.id || '')) || [],
    })),
    tablePending: false,
  };
}

export async function createBugReportForUser(
  scopedClient: SupabaseClient,
  params: {
    userId: string;
    title: string;
    description: string;
    affectedPage: string;
    deviceConsented: boolean;
    deviceInfo: BugReportDeviceMetadata;
    attachment?: ValidatedAttachmentInput;
  }
): Promise<BugReportRecord> {
  const { data, error } = await scopedClient
    .from('bug_reports')
    .insert({
      user_id: params.userId,
      title: params.title,
      description: params.description,
      affected_page: params.affectedPage,
      device_consented: params.deviceConsented,
      device_info_json: params.deviceConsented ? params.deviceInfo : {},
      status: 'Open',
    })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Unable to submit bug report.');
  }

  const bugId = String(data.id);
  const attachments: SupportAttachmentRecord[] = [];
  if (params.attachment) {
    const { data: attRow, error: attErr } = await scopedClient
      .from('support_attachments')
      .insert({
        bug_report_id: bugId,
        user_id: params.userId,
        file_name: params.attachment.fileName,
        mime_type: params.attachment.mimeType,
        byte_size: params.attachment.byteSize,
        data_url: params.attachment.dataUrl,
      })
      .select('*')
      .single();
    if (!attErr && attRow) {
      attachments.push(mapAttachmentRow(attRow as Record<string, unknown>));
    }
  }

  await createSupportNotification(scopedClient, {
    userId: params.userId,
    category: 'support_ticket_update',
    title: `Bug report logged: ${params.title.slice(0, 60)}`,
    message: `Thank you for reporting an issue on ${params.affectedPage}. Our team reviews confirmed bug reports in priority order.`,
    actionView: 'bug-reports',
    referenceId: bugId,
  });

  return {
    id: bugId,
    userId: String(data.user_id),
    title: String(data.title),
    description: String(data.description),
    affectedPage: String(data.affected_page),
    deviceInfo: params.deviceConsented ? params.deviceInfo : {},
    deviceConsented: params.deviceConsented,
    status: 'Open',
    adminNotes: '',
    createdAt: String(data.created_at),
    updatedAt: typeof data.updated_at === 'string' ? data.updated_at : undefined,
    attachments,
  };
}

export async function listUserSupportNotifications(
  scopedClient: SupabaseClient,
  userId: string
): Promise<{ notifications: SupportNotificationRecord[]; tablePending: boolean }> {
  const { data, error } = await scopedClient
    .from('support_notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    if (isMissingTableError(error)) {
      return { notifications: [], tablePending: true };
    }
    throw new Error(error.message);
  }

  return {
    notifications: ((data || []) as Array<Record<string, unknown>>).map((row) => ({
      id: String(row.id || ''),
      userId: String(row.user_id || ''),
      category: row.category as SupportNotificationCategory,
      title: String(row.title || ''),
      message: String(row.message || ''),
      actionView: (ALLOWED_NOTIFICATION_VIEWS.has(row.action_view as InAppNotification['actionView'])
        ? row.action_view
        : 'notifications') as InAppNotification['actionView'],
      referenceId: String(row.reference_id || ''),
      isRead: Boolean(row.is_read),
      createdAt: String(row.created_at || ''),
    })),
    tablePending: false,
  };
}

// ============================================================
// ADMIN SUPPORT GOVERNANCE & ANALYTICS FUNCTIONS
// ============================================================

export async function listAdminSupportTickets(
  dbClient: SupabaseClient | null,
  filters: { status?: string; priority?: string; q?: string }
): Promise<{ tickets: SupportTicketRecord[]; tablePending: boolean }> {
  if (!dbClient) return { tickets: [], tablePending: true };

  let query = dbClient
    .from('support_tickets')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(120);

  if (filters.status && filters.status !== 'all') {
    query = query.eq('status', filters.status);
  }
  if (filters.priority && filters.priority !== 'all') {
    query = query.eq('priority', filters.priority);
  }

  const { data: ticketRows, error } = await query;
  if (error) {
    if (isMissingTableError(error)) {
      return { tickets: [], tablePending: true };
    }
    return { tickets: [], tablePending: false };
  }

  let rows = (ticketRows || []) as Array<Record<string, unknown>>;
  if (filters.q && filters.q.trim()) {
    const needle = filters.q.trim().toLowerCase();
    rows = rows.filter(
      (r) =>
        String(r.subject || '').toLowerCase().includes(needle) ||
        String(r.ticket_code || '').toLowerCase().includes(needle) ||
        String(r.user_email || '').toLowerCase().includes(needle) ||
        String(r.category || '').toLowerCase().includes(needle)
    );
  }

  if (rows.length === 0) return { tickets: [], tablePending: false };

  const ticketIds = rows.map((r) => String(r.id));
  const [msgRes, attRes] = await Promise.all([
    dbClient
      .from('support_messages')
      .select('*')
      .in('ticket_id', ticketIds)
      .order('created_at', { ascending: true }),
    dbClient
      .from('support_attachments')
      .select('*')
      .in('ticket_id', ticketIds),
  ]);

  const msgMap = new Map<string, SupportMessageRecord[]>();
  for (const raw of (msgRes.data || []) as Array<Record<string, unknown>>) {
    const mapped = mapMessageRow(raw);
    const list = msgMap.get(mapped.ticketId) || [];
    list.push(mapped);
    msgMap.set(mapped.ticketId, list);
  }

  const attMap = new Map<string, SupportAttachmentRecord[]>();
  for (const raw of (attRes.data || []) as Array<Record<string, unknown>>) {
    const mapped = mapAttachmentRow(raw);
    if (!mapped.ticketId) continue;
    const list = attMap.get(mapped.ticketId) || [];
    list.push(mapped);
    attMap.set(mapped.ticketId, list);
  }

  return {
    tickets: rows.map((r) => mapTicketRow(r, msgMap, attMap)),
    tablePending: false,
  };
}

export async function listAdminFeedback(
  dbClient: SupabaseClient | null,
  category?: string
): Promise<{ feedback: CustomerFeedbackRecord[]; tablePending: boolean }> {
  if (!dbClient) return { feedback: [], tablePending: true };
  let q = dbClient
    .from('customer_feedback')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(150);
  if (category && category !== 'all') {
    q = q.eq('category', category);
  }
  const { data, error } = await q;
  if (error) {
    if (isMissingTableError(error)) return { feedback: [], tablePending: true };
    return { feedback: [], tablePending: false };
  }
  return {
    feedback: ((data || []) as Array<Record<string, unknown>>).map((row) => ({
      id: String(row.id || ''),
      userId: String(row.user_id || ''),
      category: row.category as CustomerFeedbackCategory,
      rating: Number(row.rating || 5),
      writtenFeedback: String(row.written_feedback || ''),
      suggestions: String(row.suggestions || ''),
      createdAt: String(row.created_at || ''),
    })),
    tablePending: false,
  };
}

export async function listAdminFeatureRequests(
  dbClient: SupabaseClient | null
): Promise<{ requests: FeatureRequestRecord[]; tablePending: boolean }> {
  if (!dbClient) return { requests: [], tablePending: true };
  const { data, error } = await dbClient
    .from('feature_requests')
    .select('*')
    .order('vote_count', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(150);
  if (error) {
    if (isMissingTableError(error)) return { requests: [], tablePending: true };
    return { requests: [], tablePending: false };
  }
  return {
    requests: ((data || []) as Array<Record<string, unknown>>).map((row) => ({
      id: String(row.id || ''),
      userId: String(row.user_id || ''),
      title: String(row.title || ''),
      normalizedTitle: typeof row.normalized_title === 'string' ? row.normalized_title : undefined,
      problemStatement: String(row.problem_statement || ''),
      category: row.category as FeatureRequestCategory,
      status: row.status as FeatureRequestStatus,
      isPublic: row.is_public !== false,
      voteCount: Number(row.vote_count || 0),
      hasVoted: false,
      adminNotes: typeof row.admin_notes === 'string' ? row.admin_notes : '',
      createdAt: String(row.created_at || ''),
      updatedAt: typeof row.updated_at === 'string' ? row.updated_at : undefined,
    })),
    tablePending: false,
  };
}

export async function listAdminBugReports(
  dbClient: SupabaseClient | null,
  status?: string
): Promise<{ reports: BugReportRecord[]; tablePending: boolean }> {
  if (!dbClient) return { reports: [], tablePending: true };
  let q = dbClient
    .from('bug_reports')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(120);
  if (status && status !== 'all') {
    q = q.eq('status', status);
  }
  const { data, error } = await q;
  if (error) {
    if (isMissingTableError(error)) return { reports: [], tablePending: true };
    return { reports: [], tablePending: false };
  }
  const rows = (data || []) as Array<Record<string, unknown>>;
  if (rows.length === 0) return { reports: [], tablePending: false };

  const ids = rows.map((r) => String(r.id));
  const { data: attRows } = await dbClient
    .from('support_attachments')
    .select('*')
    .in('bug_report_id', ids);

  const attMap = new Map<string, SupportAttachmentRecord[]>();
  for (const raw of (attRows || []) as Array<Record<string, unknown>>) {
    const mapped = mapAttachmentRow(raw);
    if (!mapped.bugReportId) continue;
    const list = attMap.get(mapped.bugReportId) || [];
    list.push(mapped);
    attMap.set(mapped.bugReportId, list);
  }

  return {
    reports: rows.map((row) => ({
      id: String(row.id || ''),
      userId: String(row.user_id || ''),
      title: String(row.title || ''),
      description: String(row.description || ''),
      affectedPage: String(row.affected_page || ''),
      deviceInfo:
        row.device_info_json && typeof row.device_info_json === 'object'
          ? (row.device_info_json as BugReportDeviceMetadata)
          : {},
      deviceConsented: Boolean(row.device_consented),
      status: row.status as BugReportStatus,
      adminNotes: typeof row.admin_notes === 'string' ? row.admin_notes : '',
      createdAt: String(row.created_at || ''),
      updatedAt: typeof row.updated_at === 'string' ? row.updated_at : undefined,
      attachments: attMap.get(String(row.id || '')) || [],
    })),
    tablePending: false,
  };
}

export async function computeAdminSupportAnalytics(
  dbClient: SupabaseClient | null
): Promise<AdminSupportAnalyticsBundle> {
  const nowIso = new Date().toISOString();
  if (!dbClient) {
    return {
      totalTickets: null,
      openTickets: null,
      inProgressTickets: null,
      waitingTickets: null,
      resolvedTickets: null,
      closedTickets: null,
      averageResolutionHours: null,
      averageFirstResponseHours: null,
      mostReportedIssues: [],
      totalFeedbackCount: null,
      averageSatisfactionRating: null,
      feedbackByCategory: [],
      commonComplaints: [],
      totalFeatureRequests: null,
      popularFeatureRequests: [],
      totalBugReports: null,
      openBugReports: null,
      dataAvailable: false,
      note: 'Support analytics require database connectivity (Supabase service role or admin session).',
      generatedAt: nowIso,
    };
  }

  const safeQuery = async (table: string, cols: string) => {
    try {
      const { data, error } = await dbClient.from(table).select(cols).limit(1000);
      if (error || !Array.isArray(data)) {
        return { rows: [] as Array<Record<string, unknown>>, pending: isMissingTableError(error) };
      }
      return { rows: data as unknown as Array<Record<string, unknown>>, pending: false };
    } catch {
      return { rows: [] as Array<Record<string, unknown>>, pending: true };
    }
  };

  const [ticketsRes, feedbackRes, featuresRes, bugsRes] = await Promise.all([
    safeQuery('support_tickets', 'id, status, category, created_at, first_response_at, resolved_at'),
    safeQuery('customer_feedback', 'id, category, rating, written_feedback, created_at'),
    safeQuery('feature_requests', 'id, title, status, vote_count'),
    safeQuery('bug_reports', 'id, status, affected_page, created_at'),
  ]);

  if (ticketsRes.pending && feedbackRes.pending && featuresRes.pending && bugsRes.pending) {
    return {
      totalTickets: null,
      openTickets: null,
      inProgressTickets: null,
      waitingTickets: null,
      resolvedTickets: null,
      closedTickets: null,
      averageResolutionHours: null,
      averageFirstResponseHours: null,
      mostReportedIssues: [],
      totalFeedbackCount: null,
      averageSatisfactionRating: null,
      feedbackByCategory: [],
      commonComplaints: [],
      totalFeatureRequests: null,
      popularFeatureRequests: [],
      totalBugReports: null,
      openBugReports: null,
      dataAvailable: false,
      note: 'Run Supabase migration 011_fitora_customer_support_feedback.sql to activate support analytics tables.',
      generatedAt: nowIso,
    };
  }

  const tickets = ticketsRes.rows;
  let openTickets = 0;
  let inProgressTickets = 0;
  let waitingTickets = 0;
  let resolvedTickets = 0;
  let closedTickets = 0;
  const issueCountMap = new Map<string, number>();
  const resolutionHours: number[] = [];
  const firstResponseHours: number[] = [];

  for (const t of tickets) {
    const st = String(t.status || '');
    if (st === 'Open') openTickets++;
    else if (st === 'In Progress') inProgressTickets++;
    else if (st === 'Waiting for User') waitingTickets++;
    else if (st === 'Resolved') resolvedTickets++;
    else if (st === 'Closed') closedTickets++;

    const cat = String(t.category || 'Other');
    issueCountMap.set(cat, (issueCountMap.get(cat) || 0) + 1);

    const createdMs = typeof t.created_at === 'string' ? new Date(t.created_at).getTime() : NaN;
    const firstRespMs =
      typeof t.first_response_at === 'string' ? new Date(t.first_response_at).getTime() : NaN;
    const resolvedMs =
      typeof t.resolved_at === 'string' ? new Date(t.resolved_at).getTime() : NaN;

    if (Number.isFinite(createdMs) && Number.isFinite(firstRespMs) && firstRespMs >= createdMs) {
      firstResponseHours.push((firstRespMs - createdMs) / 3_600_000);
    }
    if (Number.isFinite(createdMs) && Number.isFinite(resolvedMs) && resolvedMs >= createdMs) {
      resolutionHours.push((resolvedMs - createdMs) / 3_600_000);
    }
  }

  const avg = (nums: number[]): number | null =>
    nums.length > 0 ? Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10 : null;

  const mostReportedIssues = Array.from(issueCountMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([category, count]) => ({ category, count }));

  const feedbackRows = feedbackRes.rows;
  const ratingSum = feedbackRows.reduce((acc, f) => acc + Number(f.rating || 0), 0);
  const averageSatisfactionRating =
    feedbackRows.length > 0 ? Math.round((ratingSum / feedbackRows.length) * 100) / 100 : null;

  const catFeedbackMap = new Map<string, { count: number; sum: number }>();
  const complaintMap = new Map<string, number>();

  for (const f of feedbackRows) {
    const cat = String(f.category || 'Overall Experience');
    const rating = Number(f.rating || 0);
    const prev = catFeedbackMap.get(cat) || { count: 0, sum: 0 };
    catFeedbackMap.set(cat, { count: prev.count + 1, sum: prev.sum + rating });

    // Derive genuine low-rating or issue complaints cleanly from actual submissions
    if (rating > 0 && rating <= 3) {
      const label = `${cat} (≤3★)`;
      complaintMap.set(label, (complaintMap.get(label) || 0) + 1);
    }
  }
  for (const b of bugsRes.rows) {
    const page = String(b.affected_page || 'Unknown Page');
    const label = `Bug: ${page}`;
    complaintMap.set(label, (complaintMap.get(label) || 0) + 1);
  }
  for (const [cat, cnt] of issueCountMap.entries()) {
    if (cnt > 0) {
      complaintMap.set(`Ticket: ${cat}`, (complaintMap.get(`Ticket: ${cat}`) || 0) + cnt);
    }
  }

  const feedbackByCategory = Array.from(catFeedbackMap.entries()).map(([category, stats]) => ({
    category,
    count: stats.count,
    avgRating: stats.count > 0 ? Math.round((stats.sum / stats.count) * 100) / 100 : null,
  }));

  const commonComplaints = Array.from(complaintMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([topic, count]) => ({ topic, count }));

  const popularFeatureRequests = [...featuresRes.rows]
    .sort((a, b) => Number(b.vote_count || 0) - Number(a.vote_count || 0))
    .slice(0, 6)
    .map((f) => ({
      id: String(f.id || ''),
      title: String(f.title || ''),
      status: f.status as FeatureRequestStatus,
      votes: Number(f.vote_count || 0),
    }));

  const openBugReports = bugsRes.rows.filter(
    (b) => b.status === 'Open' || b.status === 'Investigating'
  ).length;

  return {
    totalTickets: ticketsRes.pending ? null : tickets.length,
    openTickets: ticketsRes.pending ? null : openTickets,
    inProgressTickets: ticketsRes.pending ? null : inProgressTickets,
    waitingTickets: ticketsRes.pending ? null : waitingTickets,
    resolvedTickets: ticketsRes.pending ? null : resolvedTickets,
    closedTickets: ticketsRes.pending ? null : closedTickets,
    averageResolutionHours: avg(resolutionHours),
    averageFirstResponseHours: avg(firstResponseHours),
    mostReportedIssues,
    totalFeedbackCount: feedbackRes.pending ? null : feedbackRows.length,
    averageSatisfactionRating,
    feedbackByCategory,
    commonComplaints,
    totalFeatureRequests: featuresRes.pending ? null : featuresRes.rows.length,
    popularFeatureRequests,
    totalBugReports: bugsRes.pending ? null : bugsRes.rows.length,
    openBugReports: bugsRes.pending ? null : openBugReports,
    dataAvailable: true,
    note: 'All support metrics reflect verified Supabase records.',
    generatedAt: nowIso,
  };
}
