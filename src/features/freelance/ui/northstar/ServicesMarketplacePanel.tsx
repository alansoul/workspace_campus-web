'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  FileUp,
  Handshake,
  MessageSquare,
  Package,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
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
import {
  OrbitBadge,
  OrbitButton,
  OrbitCard,
  OrbitDrawer,
  OrbitEmptyState,
  OrbitFilterChip,
  OrbitSectionHeader,
  OrbitSkeleton,
  OrbitStatusBanner,
  orbitInputClass,
} from '../orbit/OrbitPrimitives';

const SERVICE_CATEGORIES = ['All', ...UNIVERSAL_WORK_CATEGORIES];

interface ServicesMarketplacePanelProps {
  mode: 'explore' | 'my-services' | 'orders' | 'offers';
  currentUserId: string;
  currency: DisplayCurrency;
  scope: 'GLOBAL' | 'CAMPUS_ONLY';
  universityId?: string | null;
  onRefreshCounts?: () => void;
  onOpenContracts?: () => void;
}

export function ServicesMarketplacePanel({
  mode,
  currentUserId,
  currency,
  scope,
  universityId,
  onRefreshCounts,
}: ServicesMarketplacePanelProps) {
  const router = useRouter();
  const [services, setServices] = useState<ServiceListingItem[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [orders, setOrders] = useState<ServiceOrderItem[]>([]);
  const [offers, setOffers] = useState<CustomOfferItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  const [activeService, setActiveService] = useState<ServiceListingItem | null>(null);
  const [selectedTier, setSelectedTier] = useState<'BASIC' | 'STANDARD' | 'PREMIUM'>('STANDARD');
  const [selectedAddonIds, setSelectedAddonIds] = useState<Set<string>>(new Set());
  const [reqAnswers, setReqAnswers] = useState<Record<string, string>>({});
  const [ordering, setOrdering] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [createStep, setCreateStep] = useState<1 | 2 | 3>(1);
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
  const [reqQuestion, setReqQuestion] = useState(
    'Share brand guidelines, repository URL, or reference files',
  );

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
        toast.error(getApiErrorMessage(err, 'Could not load service workspace.'));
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

  const handleToggleServiceStatus = async (svc: ServiceListingItem) => {
    const nextStatus = svc.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    setBusyActionId(svc.id);
    try {
      await workflowV2Service.updateServiceStatus(svc.id, nextStatus);
      toast.success(`Service ${nextStatus === 'ACTIVE' ? 'activated' : 'paused'}.`);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update listing status.'));
    } finally {
      setBusyActionId(null);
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
      toast.success('Service ordered! Escrow contract & workroom chat provisioned.');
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
            answer:
              'Your order links directly to Northstar Escrow and releases only upon approval.',
          },
        ],
      });

      toast.success('Service package published!');
      setShowCreate(false);
      setCreateStep(1);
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

  const activePkg =
    activeService?.packages.find((p) => p.tier === selectedTier) ??
    activeService?.packages[0];
  const addonsSumMinor = (activeService?.addons || [])
    .filter((a) => selectedAddonIds.has(a.id))
    .reduce((sum, a) => sum + Number(a.priceMinor), 0);
  const modalTotalMinor = Number(activePkg?.priceMinor || 0) + addonsSumMinor;

  // -------------------------------------------------------------------------
  // MODE: SERVICE ORDERS
  // -------------------------------------------------------------------------
  if (mode === 'orders') {
    return (
      <div className="space-y-5">
        <OrbitSectionHeader
          eyebrow="Fixed-Package Fulfillment"
          title="Service Orders"
          description="Productized escrow orders synced directly with requirements, universal deliverables, and client sign-off."
          actions={
            <OrbitButton
              variant="secondary"
              size="sm"
              onClick={() => void loadData()}
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh Orders
            </OrbitButton>
          }
        />

        {loading ? (
          <OrbitSkeleton rows={3} />
        ) : orders.length === 0 ? (
          <OrbitEmptyState
            icon={Package}
            title="No service orders yet"
            description="Order a 3-tier service package from the Service Catalog or publish your own storefront listing."
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const isBuyer = order.buyerId === currentUserId;
              const isSeller = order.sellerId === currentUserId;
              return (
                <OrbitCard key={order.id} className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <OrbitBadge
                          tone={
                            order.status === 'COMPLETED'
                              ? 'success'
                              : order.status === 'REQUIREMENTS_NEEDED'
                                ? 'warning'
                                : 'indigo'
                          }
                          withDot
                        >
                          {order.status.replace(/_/g, ' ')}
                        </OrbitBadge>
                        <OrbitBadge tone="neutral">{order.packageTier} Tier</OrbitBadge>
                        <span className="text-[12px] text-[var(--orbit-text-secondary)]">
                          {isBuyer ? 'Buyer Order' : 'Client Order'} · {order.deliveryDays}d
                          delivery
                        </span>
                      </div>
                      <h3 className="text-[17px] font-semibold text-[var(--orbit-text)]">
                        {order.service?.title || 'Service Order'}
                      </h3>
                    </div>
                    <div className="text-right">
                      <p className="orbit-tabular text-[18px] font-semibold text-[var(--orbit-text)]">
                        {formatDisplayMoney(order.totalMinor, currency)}
                      </p>
                      <p className="text-[12px] text-[var(--orbit-text-muted)]">
                        {order.revisionsIncluded} revisions included
                      </p>
                    </div>
                  </div>

                  {isBuyer && order.status === 'REQUIREMENTS_NEEDED' && (
                    <OrbitStatusBanner
                      tone="warning"
                      title="Client brief needed to start the delivery countdown"
                      description="Provide brand guidelines, credentials, or context below."
                    />
                  )}
                  {isBuyer && order.status === 'REQUIREMENTS_NEEDED' && (
                    <div className="space-y-2.5">
                      <textarea
                        rows={2}
                        value={reqDrafts[order.id] || ''}
                        onChange={(e) =>
                          setReqDrafts((prev) => ({
                            ...prev,
                            [order.id]: e.target.value,
                          }))
                        }
                        placeholder="Share project specifications, asset links, or brand requirements..."
                        className={orbitInputClass}
                      />
                      <OrbitButton
                        size="sm"
                        onClick={async () => {
                          try {
                            await workflowV2Service.submitOrderRequirements(order.id, {
                              brief:
                                reqDrafts[order.id] ||
                                'Confirmed standard package requirements.',
                            });
                            toast.success('Requirements sent! Order is now In Progress.');
                            await loadData();
                          } catch (err) {
                            toast.error(
                              getApiErrorMessage(err, 'Could not submit requirements.'),
                            );
                          }
                        }}
                      >
                        Submit Requirements &amp; Start Timer
                      </OrbitButton>
                    </div>
                  )}

                  {isSeller &&
                    (order.status === 'IN_PROGRESS' ||
                      order.status === 'REVISION_REQUESTED') && (
                      <OrbitCard subtle padding="p-4" className="space-y-3">
                        <p className="text-[13px] font-semibold text-[var(--orbit-text)]">
                          Deliver Completed Package (Files, Folders, Audio, PDFs &amp; Links)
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
                          className={orbitInputClass}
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
                        <div className="flex justify-end">
                          <OrbitButton
                            size="sm"
                            disabled={busyActionId === order.id}
                            onClick={async () => {
                              setBusyActionId(order.id);
                              try {
                                await workflowV2Service.deliverServiceOrder(order.id, {
                                  notes:
                                    deliveryNotes[order.id] ||
                                    'Delivered according to package scope.',
                                  files: deliveryFiles[order.id] || [],
                                });
                                toast.success('Delivery dispatched for buyer approval.');
                                setDeliveryNotes((prev) => ({
                                  ...prev,
                                  [order.id]: '',
                                }));
                                setDeliveryFiles((prev) => ({
                                  ...prev,
                                  [order.id]: [],
                                }));
                                await loadData();
                                onRefreshCounts?.();
                              } catch (err) {
                                toast.error(
                                  getApiErrorMessage(err, 'Could not deliver order.'),
                                );
                              } finally {
                                setBusyActionId(null);
                              }
                            }}
                          >
                            {busyActionId === order.id
                              ? 'Dispatching...'
                              : 'Deliver Order'}
                          </OrbitButton>
                        </div>
                      </OrbitCard>
                    )}

                  {(order.deliveryNotes ||
                    (Array.isArray(order.deliveryFilesJson) &&
                      order.deliveryFilesJson.length > 0)) && (
                    <div className="rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/50 p-4 space-y-3">
                      <p className="text-[12.5px] font-semibold text-[var(--orbit-text)]">
                        Latest Delivery Submission
                      </p>
                      <DeliverableMediaGallery
                        notes={order.deliveryNotes}
                        fileRefs={order.deliveryFilesJson}
                      />
                      {isBuyer && order.status === 'DELIVERED' && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          <OrbitButton
                            size="sm"
                            disabled={busyActionId === order.id}
                            onClick={async () => {
                              setBusyActionId(order.id);
                              try {
                                await workflowV2Service.reviewServiceOrder(
                                  order.id,
                                  'APPROVE',
                                );
                                toast.success('Delivery approved & order settled.');
                                await loadData();
                                onRefreshCounts?.();
                              } catch (err) {
                                toast.error(
                                  getApiErrorMessage(err, 'Could not approve delivery.'),
                                );
                              } finally {
                                setBusyActionId(null);
                              }
                            }}
                          >
                            Approve Delivery
                          </OrbitButton>
                          <OrbitButton
                            variant="secondary"
                            size="sm"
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
                                toast.error(
                                  getApiErrorMessage(
                                    err,
                                    'Could not request revision.',
                                  ),
                                );
                              } finally {
                                setBusyActionId(null);
                              }
                            }}
                          >
                            Request Revision
                          </OrbitButton>
                        </div>
                      )}
                    </div>
                  )}
                </OrbitCard>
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
        <OrbitSectionHeader
          eyebrow="Bespoke Quotations"
          title="Custom Offers"
          description="Issue fixed-scope quotes directly to collaborators. Accepting creates a funded contract room automatically."
          actions={
            <OrbitButton size="sm" onClick={() => setShowOfferForm((v) => !v)}>
              <Plus className="h-3.5 w-3.5" /> New Quotation
            </OrbitButton>
          }
        />

        {showOfferForm && (
          <OrbitCard>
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
                  toast.success('Custom quotation sent.');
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
              className="space-y-4"
            >
              {recentContacts.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[12px] font-medium text-[var(--orbit-text-secondary)]">
                    Recent collaborators:
                  </span>
                  {recentContacts.map((contact) => {
                    const selected =
                      offerRecipientId.trim() === contact.id ||
                      (contact.username &&
                        offerRecipientId.trim() === `@${contact.username}`);
                    return (
                      <OrbitFilterChip
                        key={contact.id}
                        label={`${contact.fullName}${contact.username ? ` (@${contact.username})` : ''}`}
                        active={Boolean(selected)}
                        onClick={() => setOfferRecipientId(contact.id)}
                      />
                    );
                  })}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  value={offerRecipientId}
                  onChange={(e) => setOfferRecipientId(e.target.value)}
                  placeholder="Client @username, email, name, or ID"
                  className={orbitInputClass}
                />
                <input
                  required
                  value={offerTitle}
                  onChange={(e) => setOfferTitle(e.target.value)}
                  placeholder="Quotation title (e.g., Next.js Analytics Suite)"
                  className={orbitInputClass}
                />
                <input
                  required
                  type="number"
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  placeholder="Agreed fee (INR)"
                  className={`${orbitInputClass} orbit-tabular`}
                />
                <input
                  required
                  type="number"
                  value={offerDays}
                  onChange={(e) => setOfferDays(e.target.value)}
                  placeholder="Delivery timeline (days)"
                  className={`${orbitInputClass} orbit-tabular`}
                />
              </div>

              <textarea
                required
                rows={3}
                value={offerDesc}
                onChange={(e) => setOfferDesc(e.target.value)}
                placeholder="Itemized deliverables, acceptance criteria & revision count..."
                className={`${orbitInputClass} py-2.5`}
              />

              <div className="flex justify-end gap-2">
                <OrbitButton
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowOfferForm(false)}
                >
                  Cancel
                </OrbitButton>
                <OrbitButton
                  type="submit"
                  size="sm"
                  disabled={busyActionId === 'create-offer'}
                >
                  {busyActionId === 'create-offer' ? 'Sending...' : 'Dispatch Quotation'}
                </OrbitButton>
              </div>
            </form>
          </OrbitCard>
        )}

        {loading ? (
          <OrbitSkeleton rows={3} />
        ) : offers.length === 0 ? (
          <OrbitEmptyState
            icon={Handshake}
            title="No custom quotations yet"
            description="Send a tailored fixed-price quote to any verified client or collaborator to launch an instant escrow contract."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {offers.map((offer) => {
              const isRecipient = offer.recipientId === currentUserId;
              return (
                <OrbitCard key={offer.id} className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <OrbitBadge
                        tone={
                          offer.status === 'ACCEPTED'
                            ? 'success'
                            : offer.status === 'DECLINED'
                              ? 'error'
                              : 'indigo'
                        }
                      >
                        {offer.status}
                      </OrbitBadge>
                      <h3 className="mt-2 text-[17px] font-semibold text-[var(--orbit-text)]">
                        {offer.title}
                      </h3>
                      <p className="text-[12px] text-[var(--orbit-text-secondary)] mt-0.5">
                        {isRecipient
                          ? `From: ${offer.sender?.fullName || 'Specialist'}`
                          : `To: ${offer.recipient?.fullName || 'Client'}`}
                      </p>
                    </div>
                    <p className="orbit-tabular text-[19px] font-semibold text-[var(--orbit-text)]">
                      {formatDisplayMoney(offer.priceMinor, currency)}
                    </p>
                  </div>

                  <p className="text-[13px] text-[var(--orbit-text-secondary)]">
                    {offer.description}
                  </p>
                  <p className="text-[12px] text-[var(--orbit-text-muted)] orbit-tabular">
                    {offer.deliveryDays} days delivery · {offer.revisions} revisions
                  </p>

                  {isRecipient && offer.status === 'PENDING' && (
                    <div className="flex gap-2 pt-2 border-t border-[var(--orbit-border)]">
                      <OrbitButton
                        size="sm"
                        disabled={busyActionId === offer.id}
                        onClick={async () => {
                          setBusyActionId(offer.id);
                          try {
                            await workflowV2Service.respondCustomOffer(
                              offer.id,
                              'ACCEPT',
                            );
                            toast.success('Quotation accepted! Escrow contract opened.');
                            await loadData();
                            onRefreshCounts?.();
                          } catch (err) {
                            toast.error(
                              getApiErrorMessage(err, 'Could not accept offer.'),
                            );
                          } finally {
                            setBusyActionId(null);
                          }
                        }}
                      >
                        Accept &amp; Launch Contract
                      </OrbitButton>
                      <OrbitButton
                        variant="secondary"
                        size="sm"
                        disabled={busyActionId === offer.id}
                        onClick={async () => {
                          setBusyActionId(offer.id);
                          try {
                            await workflowV2Service.respondCustomOffer(
                              offer.id,
                              'DECLINE',
                            );
                            toast.success('Quotation declined.');
                            await loadData();
                            onRefreshCounts?.();
                          } catch (err) {
                            toast.error(
                              getApiErrorMessage(err, 'Could not decline offer.'),
                            );
                          } finally {
                            setBusyActionId(null);
                          }
                        }}
                      >
                        Decline
                      </OrbitButton>
                    </div>
                  )}
                </OrbitCard>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // MODE: EXPLORE SERVICES / MY SERVICES
  // -------------------------------------------------------------------------
  const visibleServices = showSavedOnly
    ? services.filter((s) => savedIds.has(s.id))
    : services;

  return (
    <div className="space-y-5">
      <OrbitSectionHeader
        eyebrow={mode === 'my-services' ? 'Seller Storefront' : 'Productized Catalog'}
        title={mode === 'my-services' ? 'My Service Packages' : 'Explore Services'}
        description={
          mode === 'my-services'
            ? 'Publish multi-tier fixed packages clients can compare and order cleanly through Northstar Escrow.'
            : 'Ready-to-commission engineering, design, media, and research services backed by clear tier deliverables.'
        }
        actions={
          <OrbitButton size="sm" onClick={() => setShowCreate(true)}>
            <Plus className="h-4 w-4" /> Create Service
          </OrbitButton>
        }
      />

      {/* Search + Category Pills */}
      <OrbitCard padding="p-4" className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--orbit-text-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search service tiers (e.g., Next.js SaaS, Figma kit, audio mix, research)..."
            className={`${orbitInputClass} pl-10`}
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SERVICE_CATEGORIES.map((cat) => (
            <OrbitFilterChip
              key={cat}
              label={cat}
              active={!showSavedOnly && category === cat}
              onClick={() => {
                setShowSavedOnly(false);
                setCategory(cat);
              }}
            />
          ))}
          <OrbitFilterChip
            label={`Saved (${savedIds.size})`}
            active={showSavedOnly}
            onClick={() => setShowSavedOnly((prev) => !prev)}
          />
        </div>
      </OrbitCard>

      {loading ? (
        <OrbitSkeleton rows={3} />
      ) : visibleServices.length === 0 ? (
        <OrbitEmptyState
          icon={Sparkles}
          title={
            showSavedOnly
              ? 'No saved service packages yet'
              : 'No matching services listed here yet'
          }
          description={
            showSavedOnly
              ? 'Bookmark any service listing card to organize options here.'
              : 'Publish a 3-tier service offering so clients can compare deliverables and order cleanly.'
          }
          action={
            !showSavedOnly ? (
              <OrbitButton onClick={() => setShowCreate(true)}>
                Publish First Service
              </OrbitButton>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {visibleServices.map((svc) => (
            <article
              key={svc.id}
              className="orbit-card group flex flex-col overflow-hidden rounded-2xl hover:border-[var(--orbit-primary)]/60 transition-colors"
            >
              <div className="relative h-40 w-full bg-[var(--orbit-surface-2)] overflow-hidden">
                {svc.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={svc.thumbnailUrl}
                    alt={svc.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-[var(--orbit-primary-soft)] p-4 text-center">
                    <OrbitBadge tone="indigo">{svc.category}</OrbitBadge>
                    <p className="mt-2 line-clamp-2 text-[12px] font-medium text-[var(--orbit-text-secondary)]">
                      {svc.skills.slice(0, 3).join(' · ') || '3-Tier Service Listing'}
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => void handleToggleSave(svc.id)}
                  aria-label={
                    savedIds.has(svc.id)
                      ? `Unsave ${svc.title}`
                      : `Save ${svc.title}`
                  }
                  aria-pressed={savedIds.has(svc.id)}
                  className={`orbit-focus-ring absolute right-3 top-3 h-8 w-8 rounded-full flex items-center justify-center shadow-sm cursor-pointer transition-colors ${
                    savedIds.has(svc.id)
                      ? 'bg-[var(--orbit-primary)] text-white'
                      : 'bg-[var(--orbit-surface)]/95 text-[var(--orbit-text-secondary)] hover:text-[var(--orbit-text)]'
                  }`}
                >
                  <Bookmark
                    className={`h-3.5 w-3.5 ${savedIds.has(svc.id) ? 'fill-current' : ''}`}
                  />
                </button>
              </div>

              <div className="flex flex-1 flex-col p-4 space-y-3">
                <div className="flex items-center gap-2.5">
                  <CircleAvatar
                    src={svc.seller?.avatarUrl}
                    name={svc.seller?.fullName || 'Specialist'}
                    sizeClass="h-8 w-8 text-[11px]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-[var(--orbit-text)]">
                      {svc.seller?.fullName || 'Northstar Specialist'}
                    </p>
                    <p className="truncate text-[11.5px] text-[var(--orbit-text-muted)]">
                      {svc.seller?.university?.shortCode
                        ? `${svc.seller.university.shortCode} Verified Student`
                        : 'Verified Seller'}
                    </p>
                  </div>

                  {(svc.reviewCount ?? 0) > 0 && Number(svc.ratingAvg) > 0 ? (
                    <span className="orbit-tabular inline-flex items-center gap-0.5 text-[12.5px] font-semibold text-[var(--orbit-text)]">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {Number(svc.ratingAvg).toFixed(1)}
                      <span className="text-[11px] font-normal text-[var(--orbit-text-muted)]">
                        ({svc.reviewCount})
                      </span>
                    </span>
                  ) : (
                    <OrbitBadge tone="citrus">New</OrbitBadge>
                  )}
                </div>

                <h3
                  onClick={() => handleOpenService(svc)}
                  className="line-clamp-2 cursor-pointer text-[16px] font-semibold leading-snug text-[var(--orbit-text)] group-hover:text-[var(--orbit-primary)] transition-colors"
                >
                  {svc.title}
                </h3>

                <div className="flex flex-wrap gap-1.5">
                  {svc.skills.slice(0, 4).map((sk) => (
                    <span
                      key={sk}
                      className="rounded-lg border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)]/70 px-2 py-0.5 text-[11.5px] text-[var(--orbit-text-secondary)]"
                    >
                      {sk}
                    </span>
                  ))}
                </div>

                <div className="mt-auto flex items-center justify-between border-t border-[var(--orbit-border)] pt-3">
                  <div>
                    <p className="text-[11px] text-[var(--orbit-text-muted)]">Starting at</p>
                    <p className="orbit-tabular text-[16px] font-semibold text-[var(--orbit-text)]">
                      {formatDisplayMoney(svc.startingPriceMinor, currency)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {mode === 'my-services' && (
                      <OrbitButton
                        size="sm"
                        variant="secondary"
                        disabled={busyActionId === svc.id}
                        onClick={() => void handleToggleServiceStatus(svc)}
                      >
                        {svc.status === 'ACTIVE' ? (
                          <>
                            <PauseCircle className="w-3.5 h-3.5" /> Pause
                          </>
                        ) : (
                          <>
                            <PlayCircle className="w-3.5 h-3.5" /> Activate
                          </>
                        )}
                      </OrbitButton>
                    )}

                    {svc.sellerId !== currentUserId && (
                      <button
                        type="button"
                        onClick={() => void handleMessageSeller(svc.sellerId)}
                        title="Pre-hire message"
                        aria-label={`Message ${svc.seller?.fullName || 'seller'}`}
                        className="orbit-focus-ring h-9 w-9 rounded-xl border border-[var(--orbit-border)] text-[var(--orbit-text-secondary)] hover:bg-[var(--orbit-surface-2)] flex items-center justify-center cursor-pointer"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                      </button>
                    )}

                    <OrbitButton size="sm" onClick={() => handleOpenService(svc)}>
                      Compare Tiers
                    </OrbitButton>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Split Service Details & 3-Tier Comparison Checkout Drawer */}
      <OrbitDrawer
        open={Boolean(activeService)}
        onClose={() => setActiveService(null)}
        title={activeService?.title || 'Service Details'}
        subtitle={activeService ? `${activeService.category} · ${activeService.seller?.fullName || 'Specialist'}` : undefined}
        widthClass="max-w-3xl"
      >
        {activeService && (
          <div className="grid grid-cols-1 md:grid-cols-[1.25fr_1fr] gap-5 items-start">
            <div className="space-y-4">
              <p className="text-[13.5px] text-[var(--orbit-text-secondary)] leading-relaxed">
                {activeService.description}
              </p>

              {/* Tier Selector */}
              <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[var(--orbit-border)] bg-[var(--orbit-surface-2)] p-1">
                {(['BASIC', 'STANDARD', 'PREMIUM'] as const).map((tier) => {
                  const pkg = activeService.packages.find((p) => p.tier === tier);
                  if (!pkg) return null;
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setSelectedTier(tier)}
                      className={`orbit-focus-ring rounded-lg py-2 px-1 text-[11.5px] font-semibold transition cursor-pointer orbit-tabular ${
                        selectedTier === tier
                          ? 'bg-[var(--orbit-primary)] text-white shadow-xs'
                          : 'text-[var(--orbit-text-secondary)] hover:text-[var(--orbit-text)]'
                      }`}
                    >
                      {tier} · {formatDisplayMoney(pkg.priceMinor, currency)}
                    </button>
                  );
                })}
              </div>

              {activePkg && (
                <OrbitCard subtle padding="p-4" className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[15px] font-semibold text-[var(--orbit-text)]">
                        {activePkg.name}
                      </p>
                      <p className="text-[12px] text-[var(--orbit-text-secondary)]">
                        {activePkg.description}
                      </p>
                    </div>
                  </div>
                  <ul className="space-y-1.5">
                    {activePkg.features.map((f, idx) => (
                      <li
                        key={idx}
                        className="flex items-center gap-2 text-[12.5px] text-[var(--orbit-text)]"
                      >
                        <Check className="h-3.5 w-3.5 text-[var(--orbit-success)] shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </OrbitCard>
              )}

              {activeService.addons.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[12.5px] font-semibold text-[var(--orbit-text)]">
                    Optional Service Extras
                  </p>
                  {activeService.addons.map((addon) => {
                    const checked = selectedAddonIds.has(addon.id);
                    return (
                      <label
                        key={addon.id}
                        className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition-colors ${
                          checked
                            ? 'border-[var(--orbit-primary)] bg-[var(--orbit-primary-soft)]'
                            : 'border-[var(--orbit-border)]'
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
                          />
                          <span className="text-[12.5px] font-medium text-[var(--orbit-text)]">
                            {addon.title}
                          </span>
                        </div>
                        <span className="orbit-tabular text-[12.5px] font-semibold text-[var(--orbit-text)]">
                          +{formatDisplayMoney(addon.priceMinor, currency)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}

              {activeService.requirements.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[12.5px] font-semibold text-[var(--orbit-text)]">
                    Project Requirements
                  </p>
                  {activeService.requirements.map((req) => (
                    <div key={req.id} className="space-y-1">
                      <label className="text-[12px] text-[var(--orbit-text-secondary)]">
                        {req.question}
                      </label>
                      <input
                        value={reqAnswers[req.id] || ''}
                        onChange={(e) =>
                          setReqAnswers((prev) => ({
                            ...prev,
                            [req.id]: e.target.value,
                          }))
                        }
                        placeholder="Share project details or links..."
                        className={orbitInputClass}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sticky Checkout Card */}
            <OrbitCard elevated padding="p-4" className="space-y-4">
              <div className="space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--orbit-primary)]">
                  Order Summary
                </span>
                <p className="orbit-tabular text-[26px] font-semibold text-[var(--orbit-text)]">
                  {formatDisplayMoney(modalTotalMinor, currency)}
                </p>
              </div>

              {activePkg && (
                <div className="space-y-2 text-[12.5px] text-[var(--orbit-text-secondary)] border-t border-[var(--orbit-border)] pt-3">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-[var(--orbit-primary)]" />
                    <span>{activePkg.deliveryDays} days delivery</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[var(--orbit-success)]" />
                    <span>{activePkg.revisions} included revisions</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[var(--orbit-blue)]" />
                    <span>Backed by Northstar Escrow</span>
                  </div>
                </div>
              )}

              <div className="space-y-2 pt-2">
                <OrbitButton
                  className="w-full"
                  disabled={ordering || activeService.sellerId === currentUserId}
                  onClick={() => void handlePlaceOrder()}
                >
                  {ordering
                    ? 'Creating Escrow Order...'
                    : activeService.sellerId === currentUserId
                      ? 'Your Own Service'
                      : `Commission Tier (${formatDisplayMoney(modalTotalMinor, currency)})`}
                </OrbitButton>

                {activeService.sellerId !== currentUserId && (
                  <OrbitButton
                    variant="secondary"
                    className="w-full"
                    onClick={() => void handleMessageSeller(activeService.sellerId)}
                  >
                    <MessageSquare className="w-4 h-4" /> Ask Question First
                  </OrbitButton>
                )}
              </div>
            </OrbitCard>
          </div>
        )}
      </OrbitDrawer>

      {/* Guided Service Creator Wizard Drawer */}
      <OrbitDrawer
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="Create 3-Tier Service Listing"
        subtitle="Package your expertise into Basic, Standard, and Premium deliverables."
      >
        <form onSubmit={handleCreateService} className="space-y-5">
          <div className="grid grid-cols-3 gap-2">
            {[
              { step: 1 as const, label: '1. Overview' },
              { step: 2 as const, label: '2. Packages' },
              { step: 3 as const, label: '3. Add-ons & Brief' },
            ].map((s) => (
              <button
                key={s.step}
                type="button"
                onClick={() => setCreateStep(s.step)}
                className={`rounded-xl border px-2.5 py-2 text-[12px] font-medium cursor-pointer ${
                  createStep === s.step
                    ? 'border-[var(--orbit-primary)] bg-[var(--orbit-primary-soft)] text-[var(--orbit-primary)] font-semibold'
                    : 'border-[var(--orbit-border)] text-[var(--orbit-text-secondary)]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {createStep === 1 && (
            <div className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-[12.5px] font-medium text-[var(--orbit-text)]">
                  Service Title
                </label>
                <input
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., Design a production Figma SaaS UI kit or build your Next.js MVP"
                  className={orbitInputClass}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[12.5px] font-medium text-[var(--orbit-text)]">
                    Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className={orbitInputClass}
                  >
                    {SERVICE_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                    <option value="CUSTOM">Custom discipline</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[12.5px] font-medium text-[var(--orbit-text)]">
                    Core Skills (comma separated)
                  </label>
                  <input
                    value={newSkills}
                    onChange={(e) => setNewSkills(e.target.value)}
                    placeholder="Next.js, Figma, NestJS..."
                    className={orbitInputClass}
                  />
                </div>
              </div>

              {newCategory === 'CUSTOM' && (
                <input
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="Enter exact discipline (e.g., Audio Mastering, CAD Modeling)"
                  className={orbitInputClass}
                />
              )}

              <div className="space-y-1">
                <label className="text-[12.5px] font-medium text-[var(--orbit-text)]">
                  Description &amp; Process
                </label>
                <textarea
                  required
                  rows={4}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Clarify deliverables, turnaround timeline, and what makes your workflow dependable..."
                  className={`${orbitInputClass} py-2.5`}
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  value={newThumb}
                  onChange={(e) => setNewThumb(e.target.value)}
                  placeholder="Cover image URL (optional)"
                  className={orbitInputClass}
                />
                <label className="orbit-focus-ring inline-flex cursor-pointer items-center gap-1.5 min-h-[40px] rounded-xl border border-[var(--orbit-border)] px-3 text-[12px] font-medium text-[var(--orbit-text)] hover:bg-[var(--orbit-surface-2)] shrink-0">
                  <FileUp className="h-3.5 w-3.5" />
                  <span>{uploadingId === 'thumb' ? 'Uploading...' : 'Upload'}</span>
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

              <div className="flex justify-end">
                <OrbitButton onClick={() => setCreateStep(2)}>
                  Next: 3-Tier Pricing <ArrowRight className="w-3.5 h-3.5" />
                </OrbitButton>
              </div>
            </div>
          )}

          {createStep === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <OrbitCard subtle padding="p-3.5" className="space-y-2">
                  <span className="text-[11px] font-semibold uppercase text-[var(--orbit-text-secondary)]">
                    Basic Starter
                  </span>
                  <input
                    type="number"
                    value={basicPrice}
                    onChange={(e) => setBasicPrice(e.target.value)}
                    className={`${orbitInputClass} orbit-tabular`}
                  />
                  <p className="text-[11px] text-[var(--orbit-text-muted)]">3 days · 2 revisions</p>
                </OrbitCard>

                <OrbitCard subtle padding="p-3.5" className="space-y-2 border-[var(--orbit-primary)]">
                  <span className="text-[11px] font-semibold uppercase text-[var(--orbit-primary)]">
                    Standard Pro
                  </span>
                  <input
                    type="number"
                    value={stdPrice}
                    onChange={(e) => setStdPrice(e.target.value)}
                    className={`${orbitInputClass} orbit-tabular`}
                  />
                  <p className="text-[11px] text-[var(--orbit-text-muted)]">5 days · 4 revisions</p>
                </OrbitCard>

                <OrbitCard subtle padding="p-3.5" className="space-y-2">
                  <span className="text-[11px] font-semibold uppercase text-[var(--orbit-text-secondary)]">
                    Premium Complete
                  </span>
                  <input
                    type="number"
                    value={premPrice}
                    onChange={(e) => setPremPrice(e.target.value)}
                    className={`${orbitInputClass} orbit-tabular`}
                  />
                  <p className="text-[11px] text-[var(--orbit-text-muted)]">7 days · 6 revisions</p>
                </OrbitCard>
              </div>

              <div className="flex items-center justify-between">
                <OrbitButton variant="secondary" onClick={() => setCreateStep(1)}>
                  Back
                </OrbitButton>
                <OrbitButton onClick={() => setCreateStep(3)}>
                  Next: Extras &amp; Brief <ArrowRight className="w-3.5 h-3.5" />
                </OrbitButton>
              </div>
            </div>
          )}

          {createStep === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_110px] gap-2">
                <input
                  value={addonTitle}
                  onChange={(e) => setAddonTitle(e.target.value)}
                  placeholder="Optional add-on title"
                  className={orbitInputClass}
                />
                <input
                  type="number"
                  value={addonPrice}
                  onChange={(e) => setAddonPrice(e.target.value)}
                  placeholder="INR"
                  className={`${orbitInputClass} orbit-tabular`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[12.5px] font-medium text-[var(--orbit-text)]">
                  Buyer Onboarding Prompt
                </label>
                <input
                  value={reqQuestion}
                  onChange={(e) => setReqQuestion(e.target.value)}
                  className={orbitInputClass}
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <OrbitButton variant="secondary" onClick={() => setCreateStep(2)}>
                  Back
                </OrbitButton>
                <OrbitButton type="submit" disabled={creating}>
                  {creating ? 'Publishing...' : 'Publish Service Listing'}
                </OrbitButton>
              </div>
            </div>
          )}
        </form>
      </OrbitDrawer>
    </div>
  );
}
