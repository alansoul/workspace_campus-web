'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  FileUp,
  Loader2,
  MessageSquare,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { CircleAvatar } from '@/features/chat/ui/CircleAvatar';
import { UNIVERSAL_WORK_CATEGORIES } from '../../constants/workCategories';
import {
  workflowV2Service,
  formatDisplayMoney,
  type DisplayCurrency,
  type ServiceListingItem,
  type ServiceOrderItem,
  type CustomOfferItem,
} from '../../services/workflowV2.service';
import { getApiErrorMessage, northstarService } from '../../services/northstar.service';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import {
  DeliverableAttachmentComposer,
  DeliverableMediaGallery,
  type DeliverableFileRef,
} from './DeliverableMediaGallery';

const SERVICE_CATEGORIES = ['All', ...UNIVERSAL_WORK_CATEGORIES];

interface ServicesMarketplacePanelProps {
  mode: 'explore' | 'my-services' | 'orders' | 'offers';
  currentUserId: string;
  currency: DisplayCurrency;
  scope: 'GLOBAL' | 'CAMPUS_ONLY';
  universityId?: string | null;
  initialCategory?: string;
  onRefreshCounts?: () => void;
  onOpenContracts?: () => void;
}

export function ServicesMarketplacePanel({
  mode,
  currentUserId,
  currency,
  scope,
  universityId,
  initialCategory = 'All',
  onRefreshCounts,
  onOpenContracts,
}: ServicesMarketplacePanelProps) {
  const router = useRouter();
  const [services, setServices] = useState<ServiceListingItem[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [orders, setOrders] = useState<ServiceOrderItem[]>([]);
  const [offers, setOffers] = useState<CustomOfferItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [category, setCategory] = useState(initialCategory);
  const [search, setSearch] = useState('');
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  // Service Detail & 3-Tier Package Order Modal
  const [activeService, setActiveService] = useState<ServiceListingItem | null>(null);
  const [selectedTier, setSelectedTier] = useState<'BASIC' | 'STANDARD' | 'PREMIUM'>('STANDARD');
  const [selectedAddonIds, setSelectedAddonIds] = useState<Set<string>>(new Set());
  const [reqAnswers, setReqAnswers] = useState<Record<string, string>>({});
  const [ordering, setOrdering] = useState(false);

  // Create Service Modal
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<string>(UNIVERSAL_WORK_CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newSkills, setNewSkills] = useState('');
  const [newThumb, setNewThumb] = useState('');
  const [basicPrice, setBasicPrice] = useState('999');
  const [stdPrice, setStdPrice] = useState('2999');
  const [premPrice, setPremPrice] = useState('7999');
  const [addonTitle, setAddonTitle] = useState('Priority 24h Delivery');
  const [addonPrice, setAddonPrice] = useState('500');
  const [reqQuestion, setReqQuestion] = useState('Share brand guidelines, repo link, or reference site');

  // Create Custom Offer Modal
  const [showOfferForm, setShowOfferForm] = useState(false);
  const [offerRecipientId, setOfferRecipientId] = useState('');
  const [offerTitle, setOfferTitle] = useState('');
  const [offerDesc, setOfferDesc] = useState('');
  const [offerPrice, setOfferPrice] = useState('3500');
  const [offerDays, setOfferDays] = useState('5');
  const [recentContacts, setRecentContacts] = useState<
    Array<{ id: string; fullName: string; username?: string | null }>
  >([]);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const loadSeqRef = useRef(0);

  // Order delivery / requirements inline states
  const [deliveryNotes, setDeliveryNotes] = useState<Record<string, string>>({});
  const [deliveryFiles, setDeliveryFiles] = useState<
    Record<string, DeliverableFileRef[]>
  >({});
  const [reqDrafts, setReqDrafts] = useState<Record<string, string>>({});
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const reqId = ++loadSeqRef.current;
    setLoading(true);
    try {
      if (mode === 'explore' || mode === 'my-services') {
        const [list, saved] = await Promise.all([
          workflowV2Service.listServices({
            category: category === 'All' ? undefined : category,
            search: search.trim() || undefined,
            scope: mode === 'explore' ? scope : undefined,
            sellerId: mode === 'my-services' ? currentUserId : undefined,
            universityId: scope === 'CAMPUS_ONLY' ? universityId ?? undefined : undefined,
          }),
          workflowV2Service.listSavedServices().catch(() => []),
        ]);
        if (reqId !== loadSeqRef.current) return;
        setServices(list);
        setSavedIds(new Set(saved.map((s) => s.id)));
      } else if (mode === 'orders') {
        const list = await workflowV2Service.listServiceOrders();
        if (reqId !== loadSeqRef.current) return;
        setOrders(list);
      } else if (mode === 'offers') {
        const [list, ctrs, orderList] = await Promise.all([
          workflowV2Service.listCustomOffers(),
          typeof northstarService.listContracts === 'function'
            ? northstarService.listContracts().catch(() => [])
            : Promise.resolve([]),
          typeof workflowV2Service.listServiceOrders === 'function'
            ? workflowV2Service.listServiceOrders().catch(() => [])
            : Promise.resolve([]),
        ]);
        if (reqId !== loadSeqRef.current) return;
        setOffers(list);
        const map = new Map<string, { id: string; fullName: string; username?: string | null }>();
        for (const c of ctrs) {
          for (const party of [c.client, c.freelancer]) {
            if (party?.id && party.id !== currentUserId) {
              map.set(party.id, {
                id: party.id,
                fullName: party.fullName,
                username: party.username,
              });
            }
          }
        }
        for (const o of orderList) {
          for (const party of [o.buyer, o.seller]) {
            if (party?.id && party.id !== currentUserId) {
              if (!map.has(party.id)) {
                map.set(party.id, { id: party.id, fullName: party.fullName });
              }
            }
          }
        }
        setRecentContacts(Array.from(map.values()));
      }
    } catch (err) {
      if (reqId === loadSeqRef.current) {
        toast.error(getApiErrorMessage(err, 'Could not load services data.'));
      }
    } finally {
      if (reqId === loadSeqRef.current) {
        setLoading(false);
      }
    }
  }, [mode, category, search, scope, currentUserId, universityId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  useAutoRefresh(loadData, { enabled: true, intervalMs: 15_000 });

  const handleOpenService = (svc: ServiceListingItem) => {
    setActiveService(svc);
    const hasStd = svc.packages.some((p) => p.tier === 'STANDARD');
    setSelectedTier(hasStd ? 'STANDARD' : (svc.packages[0]?.tier ?? 'BASIC'));
    setSelectedAddonIds(new Set());
    setReqAnswers({});
  };

  const handleToggleSave = async (svcId: string) => {
    const isSaved = savedIds.has(svcId);
    try {
      if (isSaved) {
        await workflowV2Service.unsaveService(svcId);
        setSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(svcId);
          return next;
        });
      } else {
        await workflowV2Service.saveService(svcId);
        setSavedIds((prev) => new Set(prev).add(svcId));
      }
    } catch {
      toast.error('Could not update saved service.');
    }
  };

  const handleMessageSeller = async (sellerId: string) => {
    try {
      const res = await workflowV2Service.startPreHireChat(sellerId);
      router.push(`/chat?channel=${encodeURIComponent(res.channelId)}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not open pre-hire chat.'));
    }
  };

  const handlePlaceOrder = async () => {
    if (!activeService) return;
    setOrdering(true);
    try {
      await workflowV2Service.createServiceOrder(activeService.id, {
        packageTier: selectedTier,
        addonIds: Array.from(selectedAddonIds),
        requirementsResponses:
          Object.keys(reqAnswers).length > 0 ? reqAnswers : undefined,
      });
      toast.success('Service ordered! Escrow contract & private chat provisioned.');
      setActiveService(null);
      onRefreshCounts?.();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not place service order.'));
    } finally {
      setOrdering(false);
    }
  };

  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const bPrice = Math.max(100, Number(basicPrice) || 999) * 100;
      const sPrice = Math.max(100, Number(stdPrice) || 2999) * 100;
      const pPrice = Math.max(100, Number(premPrice) || 7999) * 100;

      const resolvedCategory =
        newCategory === 'CUSTOM'
          ? customCategory.trim() || 'Events, Campus Logistics & General Work'
          : newCategory;

      await workflowV2Service.createService({
        title: newTitle,
        category: resolvedCategory,
        visibilityScope: scope,
        description: newDesc,
        skills: newSkills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        thumbnailUrl: newThumb.trim() || undefined,
        packages: [
          {
            tier: 'BASIC',
            name: 'Basic Starter',
            description: 'Focused starter deliverable with clean handoff.',
            priceMinor: bPrice,
            deliveryDays: 3,
            revisions: 2,
            features: ['Core deliverable', 'Responsive layout', '2 revisions'],
          },
          {
            tier: 'STANDARD',
            name: 'Standard Pro',
            description: 'Most popular full-featured multi-page/module build.',
            priceMinor: sPrice,
            deliveryDays: 5,
            revisions: 4,
            features: [
              'Complete production build',
              'Source files & docs',
              '4 revisions',
            ],
          },
          {
            tier: 'PREMIUM',
            name: 'Premium Complete',
            description: 'End-to-end solution with backend, deployment & priority QA.',
            priceMinor: pPrice,
            deliveryDays: 7,
            revisions: 6,
            features: [
              'Full-stack integration',
              'Deployment & walkthrough',
              'Priority revisions',
            ],
          },
        ],
        addons: addonTitle.trim()
          ? [
              {
                title: addonTitle.trim(),
                priceMinor: Math.max(100, Number(addonPrice) || 500) * 100,
                extraDays: 0,
              },
            ]
          : [],
        requirements: reqQuestion.trim()
          ? [{ question: reqQuestion.trim(), fieldType: 'TEXT', required: true }]
          : [],
        faqs: [
          {
            question: 'How does milestone protection work?',
            answer: 'Your order links directly to Northstar Escrow and releases only upon approval.',
          },
        ],
      });

      toast.success('Service published to Explore Services!');
      setShowCreate(false);
      setNewTitle('');
      setNewDesc('');
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not publish service.'));
    } finally {
      setCreating(false);
    }
  };

  const handleUploadThumbnail = async (file: File) => {
    setUploadingId('thumb');
    try {
      const uploaded = await workflowV2Service.uploadAttachment(file);
      setNewThumb(uploaded.fileUrl);
      toast.success('Cover image uploaded!');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not upload cover image.'));
    } finally {
      setUploadingId(null);
    }
  };

  // Compute live checkout total in modal
  const activePkg = activeService?.packages.find((p) => p.tier === selectedTier) ?? activeService?.packages[0];
  const addonsSumMinor = (activeService?.addons || [])
    .filter((a) => selectedAddonIds.has(a.id))
    .reduce((sum, a) => sum + Number(a.priceMinor), 0);
  const modalTotalMinor = (Number(activePkg?.priceMinor) || 0) + addonsSumMinor;

  // -------------------------------------------------------------------------
  // MODE: SERVICE ORDERS
  // -------------------------------------------------------------------------
  if (mode === 'orders') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-zinc-900">Service Orders</h2>
            <p className="text-sm text-zinc-500">
              Instant-purchase service orders linked directly to Northstar Escrow & private chat.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-14 text-sm text-zinc-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#0F9D68]" /> Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center">
            <Package className="mx-auto mb-2 h-8 w-8 text-zinc-400" />
            <p className="text-sm font-medium text-zinc-800">No service orders yet</p>
            <p className="mt-1 text-xs text-zinc-500">
              Browse Explore Services to order a package or publish your own service to receive orders.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const isBuyer = order.buyerId === currentUserId;
              const isSeller = order.sellerId === currentUserId;
              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#DCFCEB] px-2.5 py-0.5 text-xs font-semibold text-[#0F6E4A]">
                          {order.status.replace(/_/g, ' ')}
                        </span>
                        <span className="rounded-full border border-zinc-200 px-2.5 py-0.5 text-xs font-medium text-zinc-600">
                          {order.packageTier} Package
                        </span>
                        <span className="text-xs text-zinc-500">
                          {isBuyer ? 'You ordered' : 'Client order'} · {order.deliveryDays}d delivery
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-zinc-900">
                        {order.service?.title || 'Service Order'}
                      </h3>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-semibold text-zinc-900 tabular-nums">
                        {formatDisplayMoney(order.totalMinor, currency)}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {order.revisionsIncluded} revisions included
                      </p>
                    </div>
                  </div>

                  {/* Step 1: Buyer submits mandatory requirements */}
                  {isBuyer && order.status === 'REQUIREMENTS_NEEDED' && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-2.5">
                      <p className="text-xs font-semibold text-amber-900">
                        Requirements needed before the seller&apos;s delivery clock starts
                      </p>
                      <textarea
                        rows={2}
                        value={reqDrafts[order.id] || ''}
                        onChange={(e) =>
                          setReqDrafts((prev) => ({ ...prev, [order.id]: e.target.value }))
                        }
                        placeholder="Share project brief, brand colors, logos, or repository links..."
                        className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs text-zinc-800 outline-none focus:border-[#0F9D68]"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await workflowV2Service.submitOrderRequirements(order.id, {
                              brief: reqDrafts[order.id] || 'Confirmed standard requirements.',
                            });
                            toast.success('Requirements submitted! Order is now In Progress.');
                            await loadData();
                          } catch (err) {
                            toast.error(getApiErrorMessage(err, 'Could not submit requirements.'));
                          }
                        }}
                        className="rounded-full bg-[#0F9D68] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0C8558] cursor-pointer"
                      >
                        Submit Requirements & Start Timer
                      </button>
                    </div>
                  )}

                  {/* Step 2: Seller delivers work with universal files, folders, audio & links */}
                  {isSeller &&
                    (order.status === 'IN_PROGRESS' || order.status === 'REVISION_REQUESTED') && (
                      <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0D1424] p-4 space-y-2.5">
                        <p className="text-xs font-semibold text-zinc-800 dark:text-slate-100">
                          Deliver completed work (files, PDFs, audio, folders, or Drive/URL links)
                        </p>
                        <textarea
                          rows={2}
                          value={deliveryNotes[order.id] || ''}
                          onChange={(e) =>
                            setDeliveryNotes((prev) => ({
                              ...prev,
                              [order.id]: e.target.value,
                            }))
                          }
                          placeholder="Summarize deliverables or paste Google Drive, Figma, GitHub, YouTube, or Dropbox links..."
                          className="w-full rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-zinc-800 dark:text-slate-100 outline-none focus:border-[#0F9D68]"
                        />
                        <DeliverableAttachmentComposer
                          items={deliveryFiles[order.id] || []}
                          disabled={busyActionId === order.id}
                          onChange={(next) =>
                            setDeliveryFiles((prev) => ({
                              ...prev,
                              [order.id]: next,
                            }))
                          }
                        />
                        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                          <button
                            type="button"
                            disabled={busyActionId === order.id}
                            onClick={async () => {
                              setBusyActionId(order.id);
                              try {
                                await workflowV2Service.deliverServiceOrder(order.id, {
                                  notes: deliveryNotes[order.id] || 'Completed as requested.',
                                  files: deliveryFiles[order.id] || [],
                                });
                                toast.success('Delivery sent to client for review!');
                                setDeliveryNotes((prev) => ({ ...prev, [order.id]: '' }));
                                setDeliveryFiles((prev) => ({ ...prev, [order.id]: [] }));
                                await loadData();
                                onRefreshCounts?.();
                              } catch (err) {
                                toast.error(getApiErrorMessage(err, 'Could not deliver order.'));
                              } finally {
                                setBusyActionId(null);
                              }
                            }}
                            className="rounded-full bg-[#0F9D68] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0C8558] disabled:opacity-60 cursor-pointer"
                          >
                            {busyActionId === order.id ? 'Delivering...' : 'Deliver Order'}
                          </button>
                        </div>
                      </div>
                    )}

                  {/* Step 3: Buyer reviews delivered work */}
                  {(order.deliveryNotes ||
                    (Array.isArray(order.deliveryFilesJson) &&
                      order.deliveryFilesJson.length > 0)) && (
                    <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-[#0D1424] p-3.5 space-y-2.5">
                      <p className="text-xs font-semibold text-zinc-800 dark:text-slate-100">
                        Latest Delivery
                      </p>
                      <DeliverableMediaGallery
                        notes={order.deliveryNotes}
                        fileRefs={order.deliveryFilesJson}
                      />
                      {isBuyer && order.status === 'DELIVERED' && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            disabled={busyActionId === order.id}
                            onClick={async () => {
                              setBusyActionId(order.id);
                              try {
                                await workflowV2Service.reviewServiceOrder(order.id, 'APPROVE');
                                toast.success('Order approved & completed!');
                                await loadData();
                                onRefreshCounts?.();
                              } catch (err) {
                                toast.error(getApiErrorMessage(err, 'Could not approve delivery.'));
                              } finally {
                                setBusyActionId(null);
                              }
                            }}
                            className="rounded-full bg-[#0F9D68] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0C8558] disabled:opacity-60 cursor-pointer"
                          >
                            {busyActionId === order.id ? 'Processing...' : 'Approve Delivery'}
                          </button>
                          <button
                            type="button"
                            disabled={busyActionId === order.id}
                            onClick={async () => {
                              setBusyActionId(order.id);
                              try {
                                await workflowV2Service.reviewServiceOrder(
                                  order.id,
                                  'REQUEST_REVISION',
                                );
                                toast.success('Revision requested.');
                                await loadData();
                                onRefreshCounts?.();
                              } catch (err) {
                                toast.error(getApiErrorMessage(err, 'Could not request revision.'));
                              } finally {
                                setBusyActionId(null);
                              }
                            }}
                            className="rounded-full border border-zinc-300 bg-white px-4 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-60 cursor-pointer"
                          >
                            Request Revision
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // MODE: CUSTOM OFFERS
  // -------------------------------------------------------------------------
  if (mode === 'offers') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-zinc-900">Custom Offers</h2>
            <p className="text-sm text-zinc-500">
              Send tailored project quotes directly to clients — accepting spawns a protected escrow contract automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowOfferForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0F9D68] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0C8558] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Create Custom Offer
          </button>
        </div>

        {showOfferForm && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusyActionId('create-offer');
              try {
                await workflowV2Service.createCustomOffer({
                  recipientId: offerRecipientId.trim(),
                  title: offerTitle,
                  description: offerDesc,
                  priceMinor: Math.max(100, Number(offerPrice) || 3500) * 100,
                  deliveryDays: Math.max(1, Number(offerDays) || 5),
                  revisions: 2,
                });
                toast.success('Custom offer sent!');
                setShowOfferForm(false);
                setOfferTitle('');
                setOfferDesc('');
                await loadData();
                onRefreshCounts?.();
              } catch (err) {
                toast.error(getApiErrorMessage(err, 'Could not send custom offer.'));
              } finally {
                setBusyActionId(null);
              }
            }}
            className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-3"
          >
            {recentContacts.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-zinc-500">
                  Quick-select client:
                </span>
                {recentContacts.map((contact) => {
                  const selected =
                    offerRecipientId.trim() === contact.id ||
                    (contact.username && offerRecipientId.trim() === `@${contact.username}`);
                  return (
                    <button
                      key={contact.id}
                      type="button"
                      onClick={() => setOfferRecipientId(contact.id)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold transition cursor-pointer ${
                        selected
                          ? 'bg-[#0F9D68] text-white'
                          : 'border border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-[#0F9D68]'
                      }`}
                    >
                      {contact.fullName}
                      {contact.username ? ` (@${contact.username})` : ''}
                    </button>
                  );
                })}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                value={offerRecipientId}
                onChange={(e) => setOfferRecipientId(e.target.value)}
                placeholder="Client @username, email, name, or User ID"
                className="rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-[#0F9D68]"
              />
              <input
                required
                value={offerTitle}
                onChange={(e) => setOfferTitle(e.target.value)}
                placeholder="Offer title (e.g. Custom Next.js Dashboard)"
                className="rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-[#0F9D68]"
              />
              <input
                required
                type="number"
                value={offerPrice}
                onChange={(e) => setOfferPrice(e.target.value)}
                placeholder="Price (INR)"
                className="rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-[#0F9D68]"
              />
              <input
                required
                type="number"
                value={offerDays}
                onChange={(e) => setOfferDays(e.target.value)}
                placeholder="Delivery days"
                className="rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-[#0F9D68]"
              />
            </div>
            <textarea
              required
              rows={2}
              value={offerDesc}
              onChange={(e) => setOfferDesc(e.target.value)}
              placeholder="Scope, deliverables, and revision policy..."
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-[#0F9D68]"
            />
            <button
              type="submit"
              disabled={busyActionId === 'create-offer'}
              className="rounded-full bg-[#0F9D68] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0C8558] disabled:opacity-60 cursor-pointer"
            >
              {busyActionId === 'create-offer' ? 'Sending...' : 'Send Offer'}
            </button>
          </form>
        )}

        {loading ? (
          <div className="py-12 text-center text-sm text-zinc-500">Loading offers...</div>
        ) : offers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
            No custom offers yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {offers.map((offer) => {
              const isRecipient = offer.recipientId === currentUserId;
              return (
                <div
                  key={offer.id}
                  className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700">
                        {offer.status}
                      </span>
                      <h3 className="mt-1.5 text-base font-semibold text-zinc-900">
                        {offer.title}
                      </h3>
                      <p className="text-[11px] text-zinc-500 mt-0.5">
                        {isRecipient
                          ? `From: ${offer.sender?.fullName || 'Specialist'}`
                          : `To: ${offer.recipient?.fullName || 'Client'}`}
                      </p>
                    </div>
                    <p className="text-lg font-semibold text-zinc-900 tabular-nums">
                      {formatDisplayMoney(offer.priceMinor, currency)}
                    </p>
                  </div>
                  <p className="text-xs text-zinc-600">{offer.description}</p>
                  <p className="text-xs text-zinc-500">
                    {offer.deliveryDays} days delivery · {offer.revisions} revisions
                  </p>
                  {isRecipient && offer.status === 'PENDING' && (
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        disabled={busyActionId === offer.id}
                        onClick={async () => {
                          setBusyActionId(offer.id);
                          try {
                            await workflowV2Service.respondCustomOffer(offer.id, 'ACCEPT');
                            toast.success('Offer accepted! Contract room created.');
                            await loadData();
                            onRefreshCounts?.();
                          } catch (err) {
                            toast.error(getApiErrorMessage(err, 'Could not accept offer.'));
                          } finally {
                            setBusyActionId(null);
                          }
                        }}
                        className="rounded-full bg-[#0F9D68] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0C8558] disabled:opacity-60 cursor-pointer"
                      >
                        {busyActionId === offer.id ? 'Accepting...' : 'Accept & Open Contract'}
                      </button>
                      <button
                        type="button"
                        disabled={busyActionId === offer.id}
                        onClick={async () => {
                          setBusyActionId(offer.id);
                          try {
                            await workflowV2Service.respondCustomOffer(offer.id, 'DECLINE');
                            toast.success('Offer declined.');
                            await loadData();
                            onRefreshCounts?.();
                          } catch (err) {
                            toast.error(getApiErrorMessage(err, 'Could not decline offer.'));
                          } finally {
                            setBusyActionId(null);
                          }
                        }}
                        className="rounded-full border border-zinc-300 px-4 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-60 cursor-pointer"
                      >
                        Decline
                      </button>
                    </div>
                  )}
                  {offer.status === 'ACCEPTED' && onOpenContracts && (
                    <button
                      type="button"
                      onClick={onOpenContracts}
                      className="rounded-full border border-[#0F9D68]/30 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-[#0F6E4A] hover:bg-emerald-100 cursor-pointer"
                    >
                      Open Contract Room →
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // MODE: EXPLORE SERVICES / MY SERVICES (Fiverr Storefront Grid)
  // -------------------------------------------------------------------------
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#0F1D2E] dark:text-white">
            {mode === 'my-services' ? 'My Published Services' : 'Explore Services'}
          </h2>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            {mode === 'my-services'
              ? 'Productized services with Basic, Standard & Premium tiers clients can order immediately.'
              : 'Browse ready-to-buy student & specialist services with transparent 3-tier packages and escrow protection.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#0F1D2E] hover:bg-[#192D45] dark:bg-gradient-to-r dark:from-[#0F9D68] dark:to-[#0D9488] px-4 py-2 text-xs font-semibold text-white shadow-xs transition cursor-pointer"
        >
          <Plus className="h-4 w-4" /> Create Service
        </button>
      </div>

      {/* Frosted Studio Search & Category Bar */}
      <div className="ns-studio-card rounded-3xl p-4 space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search services like React website, Figma UI, Python automation, logo design..."
            className="w-full rounded-full border border-[#DDE5F0] dark:border-white/10 bg-white/85 dark:bg-slate-950/80 py-2.5 pl-10 pr-4 text-sm text-[#0F1D2E] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-[#0F9D68] focus:bg-white dark:focus:bg-slate-950"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SERVICE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setShowSavedOnly(false);
                setCategory(cat);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                !showSavedOnly && category === cat
                  ? 'bg-[#0F1D2E] dark:bg-gradient-to-r dark:from-[#0F9D68] dark:to-[#0D9488] text-white font-semibold shadow-2xs'
                  : 'border border-[#DDE5F0] dark:border-white/10 bg-white/85 dark:bg-slate-900 text-[#475569] dark:text-slate-300 hover:border-[#0F9D68]/40 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowSavedOnly((prev) => !prev)}
            className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
              showSavedOnly
                ? 'bg-gradient-to-r from-[#0F9D68] to-[#0D9488] text-white'
                : 'border border-[#DDE5F0] dark:border-white/10 bg-white/85 dark:bg-slate-900 text-[#475569] dark:text-slate-300 hover:border-[#0F9D68]/40 dark:hover:bg-slate-800'
            }`}
          >
            <Bookmark className={`h-3 w-3 ${showSavedOnly ? 'fill-current' : ''}`} />
            Saved ({savedIds.size})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-sm text-[#64748B] dark:text-slate-400">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#0F9D68]" /> Loading services...
        </div>
      ) : (showSavedOnly ? services.filter((s) => savedIds.has(s.id)) : services).length === 0 ? (
        <div className="ns-studio-card rounded-3xl border-dashed p-12 text-center space-y-3">
          <Sparkles className="mx-auto h-8 w-8 text-[#0F9D68]" />
          <div>
            <p className="text-base font-semibold text-[#0F1D2E] dark:text-white">
              {showSavedOnly ? 'No saved services yet' : 'No services published in this category yet'}
            </p>
            <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
              {showSavedOnly
                ? 'Click the bookmark icon on any service card to save it here.'
                : 'Be the first specialist to publish a 3-tier service listing with instant package checkout.'}
            </p>
          </div>
          {!showSavedOnly && (
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="rounded-full bg-[#0F1D2E] hover:bg-[#192D45] dark:bg-gradient-to-r dark:from-[#0F9D68] dark:to-[#0D9488] px-5 py-2 text-xs font-semibold text-white cursor-pointer shadow-xs"
            >
              Publish First Service
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {(showSavedOnly ? services.filter((s) => savedIds.has(s.id)) : services).map((svc) => (
            <article
              key={svc.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#111827] transition hover:border-zinc-300 dark:hover:border-emerald-500/40 hover:shadow-md"
            >
              {/* Cover thumbnail */}
              <div className="relative h-40 w-full bg-zinc-100 dark:bg-slate-900 overflow-hidden">
                {svc.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={svc.thumbnailUrl}
                    alt={svc.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#DCFCEB] to-zinc-100 dark:from-emerald-950/50 dark:to-slate-900 p-4 text-center">
                    <span className="rounded-full bg-white dark:bg-slate-900/90 px-3 py-1 text-xs font-semibold text-[#0F6E4A] dark:text-emerald-300 border border-transparent dark:border-emerald-500/25 shadow-2xs">
                      {svc.category}
                    </span>
                    <p className="mt-2 line-clamp-2 text-xs font-medium text-zinc-600 dark:text-slate-300">
                      {svc.skills.slice(0, 3).join(' · ') || '3-Tier Service Package'}
                    </p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => void handleToggleSave(svc.id)}
                  aria-label={savedIds.has(svc.id) ? `Unsave ${svc.title}` : `Save ${svc.title}`}
                  aria-pressed={savedIds.has(svc.id)}
                  className={`absolute right-3 top-3 rounded-full p-2 shadow-xs backdrop-blur-xs cursor-pointer transition-colors ${
                    savedIds.has(svc.id)
                      ? 'bg-[#0F9D68] text-white'
                      : 'bg-white/90 dark:bg-slate-900/90 text-zinc-600 dark:text-slate-300 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <Bookmark className={`h-3.5 w-3.5 ${savedIds.has(svc.id) ? 'fill-current' : ''}`} />
                </button>
              </div>

              {/* Card Body */}
              <div className="flex flex-1 flex-col p-4 space-y-3">
                <div className="flex items-center gap-2.5">
                  <CircleAvatar
                    src={svc.seller?.avatarUrl}
                    name={svc.seller?.fullName || 'Specialist'}
                    sizeClass="h-8 w-8 text-[11px]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-zinc-900 dark:text-white">
                      {svc.seller?.fullName || 'Northstar Specialist'}
                    </p>
                    <p className="truncate text-[11px] text-zinc-500 dark:text-slate-400">
                      {svc.seller?.university?.shortCode
                        ? `${svc.seller.university.shortCode} Verified Student`
                        : 'Verified Marketplace Seller'}
                    </p>
                  </div>
                  {(svc.reviewCount ?? 0) > 0 && Number(svc.ratingAvg) > 0 ? (
                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-zinc-800 dark:text-slate-100">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {Number(svc.ratingAvg).toFixed(1)}
                      <span className="text-[11px] font-normal text-zinc-500 dark:text-slate-400">
                        ({svc.reviewCount})
                      </span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-zinc-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:text-slate-300">
                      <Star className="h-3 w-3 text-zinc-400" />
                      New
                    </span>
                  )}
                </div>

                <h3
                  onClick={() => handleOpenService(svc)}
                  className="line-clamp-2 cursor-pointer text-[15px] font-semibold leading-snug text-zinc-900 dark:text-white group-hover:text-[#0F9D68] dark:group-hover:text-emerald-400"
                >
                  {svc.title}
                </h3>

                <div className="flex flex-wrap gap-1">
                  {svc.skills.slice(0, 4).map((sk) => (
                    <span
                      key={sk}
                      className="rounded-md bg-zinc-100 dark:bg-slate-800/90 px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:text-slate-300"
                    >
                      {sk}
                    </span>
                  ))}
                </div>

                <div className="mt-auto flex items-center justify-between border-t border-zinc-100 pt-3">
                  <div>
                    <p className="text-[11px] text-zinc-500">Starting at</p>
                    <p className="text-base font-bold text-zinc-900 tabular-nums">
                      {formatDisplayMoney(svc.startingPriceMinor, currency)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {svc.sellerId !== currentUserId && (
                      <button
                        type="button"
                        onClick={() => void handleMessageSeller(svc.sellerId)}
                        title="Pre-hire message"
                        className="rounded-full border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 cursor-pointer"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleOpenService(svc)}
                      className="rounded-full bg-[#0F9D68] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0C8558] cursor-pointer"
                    >
                      Compare Tiers
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* 3-TIER PACKAGE & EXTRAS ORDER MODAL (Fiverr-style) */}
      {activeService && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded-full bg-[#DCFCEB] px-2.5 py-0.5 text-xs font-semibold text-[#0F6E4A]">
                  {activeService.category}
                </span>
                <h3 className="mt-2 text-xl font-semibold text-zinc-900">
                  {activeService.title}
                </h3>
                <p className="mt-1 text-sm text-zinc-600">{activeService.description}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveService(null)}
                className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* 3-Tier Switcher */}
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-zinc-100 p-1">
              {(['BASIC', 'STANDARD', 'PREMIUM'] as const).map((tier) => {
                const pkg = activeService.packages.find((p) => p.tier === tier);
                if (!pkg) return null;
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setSelectedTier(tier)}
                    className={`rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                      selectedTier === tier
                        ? 'bg-white text-zinc-900 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {tier} · {formatDisplayMoney(pkg.priceMinor, currency)}
                  </button>
                );
              })}
            </div>

            {activePkg && (
              <div className="rounded-xl border border-zinc-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-base font-semibold text-zinc-900">{activePkg.name}</p>
                    <p className="text-xs text-zinc-500">{activePkg.description}</p>
                  </div>
                  <p className="text-xl font-bold text-zinc-900 tabular-nums">
                    {formatDisplayMoney(activePkg.priceMinor, currency)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-4 text-xs text-zinc-600">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#0F9D68]" /> {activePkg.deliveryDays} days delivery
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#0F9D68]" /> {activePkg.revisions} revisions
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#0F9D68]" /> Escrow Protected
                  </span>
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                  {activePkg.features.map((f, idx) => (
                    <li key={idx} className="flex items-center gap-1.5 text-xs text-zinc-700">
                      <Check className="h-3.5 w-3.5 text-[#0F9D68]" /> {f}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Service Extras */}
            {activeService.addons.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-zinc-800">Optional Service Extras</p>
                <div className="space-y-2">
                  {activeService.addons.map((addon) => {
                    const checked = selectedAddonIds.has(addon.id);
                    return (
                      <label
                        key={addon.id}
                        className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 ${
                          checked ? 'border-[#0F9D68] bg-[#DCFCEB]/50' : 'border-zinc-200'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              setSelectedAddonIds((prev) => {
                                const next = new Set(prev);
                                if (next.has(addon.id)) next.delete(addon.id);
                                else next.add(addon.id);
                                return next;
                              });
                            }}
                            className="accent-[#0F9D68]"
                          />
                          <span className="text-xs font-medium text-zinc-800">{addon.title}</span>
                        </div>
                        <span className="text-xs font-semibold text-zinc-900 tabular-nums">
                          +{formatDisplayMoney(addon.priceMinor, currency)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Optional Upfront Requirements */}
            {activeService.requirements.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-zinc-800">
                  Order Requirements (Optional now, or submit right after checkout)
                </p>
                {activeService.requirements.map((req) => (
                  <div key={req.id} className="space-y-1">
                    <label className="text-xs text-zinc-600">{req.question}</label>
                    <input
                      value={reqAnswers[req.id] || ''}
                      onChange={(e) =>
                        setReqAnswers((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      placeholder="Enter your project details or link..."
                      className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs outline-none focus:border-[#0F9D68]"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4">
              <div>
                <p className="text-xs text-zinc-500">Total Escrow Order</p>
                <p className="text-2xl font-bold text-zinc-900 tabular-nums">
                  {formatDisplayMoney(modalTotalMinor, currency)}
                </p>
              </div>
              <div className="flex gap-2">
                {activeService.sellerId !== currentUserId && (
                  <button
                    type="button"
                    onClick={() => void handleMessageSeller(activeService.sellerId)}
                    className="rounded-full border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                  >
                    Message Seller
                  </button>
                )}
                <button
                  type="button"
                  disabled={ordering || activeService.sellerId === currentUserId}
                  onClick={() => void handlePlaceOrder()}
                  className="rounded-full bg-[#0F9D68] px-6 py-2 text-xs font-semibold text-white hover:bg-[#0C8558] disabled:opacity-50 cursor-pointer"
                >
                  {ordering
                    ? 'Creating Escrow Order...'
                    : activeService.sellerId === currentUserId
                      ? 'Your Own Service'
                      : `Continue (${formatDisplayMoney(modalTotalMinor, currency)})`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE SERVICE WIZARD MODAL */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleCreateService}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-zinc-900">Publish a New Service</h3>
                <p className="text-xs text-zinc-500">
                  Create a Fiverr-style 3-tier service listing connected to Northstar Escrow.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-full p-1 text-zinc-400 hover:bg-zinc-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-zinc-700">Service Title</label>
                <input
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., I will edit a crisp YouTube video, design a UI kit, or build your Next.js app"
                  className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-[#0F9D68]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-700">Category (any work type)</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-[#0F9D68]"
                >
                  {SERVICE_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="CUSTOM">Other (Enter custom work type)</option>
                </select>
                {newCategory === 'CUSTOM' && (
                  <input
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="Type your exact work field (e.g., Podcast Editing, CAD Drafting, GST Filing)"
                    className="mt-2 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs outline-none focus:border-[#0F9D68]"
                  />
                )}
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-700">Skills (comma separated)</label>
                <input
                  value={newSkills}
                  onChange={(e) => setNewSkills(e.target.value)}
                  placeholder="e.g., Figma, Premiere Pro, Excel, NestJS, Tutoring"
                  className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-[#0F9D68]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-zinc-700">Description</label>
                <textarea
                  required
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Explain what clients get, your process, and deliverables..."
                  className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-[#0F9D68]"
                />
              </div>

              <div className="sm:col-span-2 flex flex-wrap items-center gap-2">
                <input
                  value={newThumb}
                  onChange={(e) => setNewThumb(e.target.value)}
                  placeholder="Cover image URL (optional)"
                  className="flex-1 rounded-xl border border-zinc-200 px-3 py-2 text-xs outline-none focus:border-[#0F9D68]"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-300 px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50">
                  <FileUp className="h-3.5 w-3.5" />
                  <span>{uploadingId === 'thumb' ? 'Uploading...' : 'Upload Cover'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadThumbnail(f);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-700">Basic Price (₹)</label>
                <input
                  type="number"
                  value={basicPrice}
                  onChange={(e) => setBasicPrice(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-[#0F9D68]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-700">Standard Price (₹)</label>
                <input
                  type="number"
                  value={stdPrice}
                  onChange={(e) => setStdPrice(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-[#0F9D68]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-700">Premium Price (₹)</label>
                <input
                  type="number"
                  value={premPrice}
                  onChange={(e) => setPremPrice(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-[#0F9D68]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-700">Optional Extra Add-on (₹)</label>
                <div className="mt-1 flex gap-1.5">
                  <input
                    value={addonTitle}
                    onChange={(e) => setAddonTitle(e.target.value)}
                    placeholder="Extra title"
                    className="flex-1 rounded-xl border border-zinc-200 px-2.5 py-2 text-xs outline-none focus:border-[#0F9D68]"
                  />
                  <input
                    type="number"
                    value={addonPrice}
                    onChange={(e) => setAddonPrice(e.target.value)}
                    className="w-20 rounded-xl border border-zinc-200 px-2.5 py-2 text-xs outline-none focus:border-[#0F9D68]"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-zinc-700">
                  Client Requirements Prompt (collected before work starts)
                </label>
                <input
                  value={reqQuestion}
                  onChange={(e) => setReqQuestion(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs outline-none focus:border-[#0F9D68]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-full border border-zinc-200 px-4 py-2 text-xs font-medium text-zinc-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="rounded-full bg-[#0F9D68] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0C8558] disabled:opacity-50 cursor-pointer"
              >
                {creating ? 'Publishing...' : 'Publish Service'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
