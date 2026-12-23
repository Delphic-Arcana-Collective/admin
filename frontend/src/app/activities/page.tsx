"use client";

import { useState, useEffect, useRef } from "react";
import NextImage from "next/image";
import { Search, Plus, SlidersHorizontal, Link as LinkIcon, Image as ImageIcon, Maximize2, X } from "lucide-react";
import { useToast } from "@/components/Toast";
import { LoadingOverlay } from "@/components/LoadingSpinner";
import { ActionDropdown } from "@/components/ActionDropdown";
import { createdToday } from "@/lib/createdToday";
import { Modal, ConfirmModal, FilterModal } from "@/components/Modal";
import {
  listExhibitions,
  createExhibition,
  updateExhibition,
  deleteExhibition,
  uploadFile,
  fetchFileAsDataUrl,
  type Exhibition,
} from "@/lib/api";
import { useI18n } from "@/i18n";
import {
  ACTIVITY_TIME_PHASE_COLORS,
  ACTIVITY_TIME_PHASES,
  DEFAULT_ACTIVITY_TIME_FILTER,
  getActivityTimePhase,
  type ActivityTimePhase,
} from "@/lib/activityTimePhase";
import {
  DEFAULT_EXHIBITION_DECISION_STATUS,
  EXHIBITION_DECISION_STATUSES,
  EXHIBITION_DECISION_STATUS_COLORS,
  isExhibitionDecisionStatus,
  type ExhibitionDecisionStatusCode,
} from "@/lib/exhibitionStatus";

function filterSelectionCount(
  selectedPhases: ActivityTimePhase[],
  selectedRegions: string[],
): number {
  let count = selectedRegions.length;
  for (const phase of ACTIVITY_TIME_PHASES) {
    const inDefault = DEFAULT_ACTIVITY_TIME_FILTER.includes(phase);
    const selected = selectedPhases.includes(phase);
    if (inDefault !== selected) count += 1;
  }
  return count;
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "-";
  return dateStr.split("T")[0];
}

function ExhibitionCoverImage({ exhibition, onLightbox }: { exhibition: Exhibition; onLightbox: (url: string) => void }) {
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  useEffect(() => {
    if (exhibition.cover_image_id) {
      fetchFileAsDataUrl(exhibition.cover_image_id).then(setImgUrl);
    }
  }, [exhibition.cover_image_id]);
  if (!imgUrl) return null;
  return (
    <div className="relative group cursor-pointer" onClick={() => onLightbox(imgUrl)}>
      <NextImage
        src={imgUrl}
        alt={exhibition.name}
        width={960}
        height={320}
        unoptimized
        className="w-full max-h-80 object-contain rounded-xs bg-gray-100"
      />
      <div className="absolute bottom-2 right-2 bg-black/50 rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
        <Maximize2 className="w-4 h-4 text-white" />
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  if (!isExhibitionDecisionStatus(status)) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700">
        {status}
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${EXHIBITION_DECISION_STATUS_COLORS[status]}`}
    >
      {t(`activities.decisionStatus.${status}`)}
    </span>
  );
}

function TimePhaseBadge({ phase }: { phase: ActivityTimePhase }) {
  const { t } = useI18n();
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${ACTIVITY_TIME_PHASE_COLORS[phase]}`}
    >
      {t(`activities.timePhase.${phase}`)}
    </span>
  );
}

function ExhibitionModal({
  isOpen,
  onClose,
  onSuccess,
  mode,
  initialData,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  mode: "create" | "edit";
  initialData?: Exhibition;
}) {
  const { t } = useI18n();
  const { pushNotification } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState<{
    region: string;
    name: string;
    start_date: string;
    end_date: string;
    location: string;
    type: string;
    booth_fee: string;
    contact: string;
    remark: string;
    status: ExhibitionDecisionStatusCode | "";
    description: string;
    link: string;
  }>({
    region: "",
    name: "",
    start_date: "",
    end_date: "",
    location: "",
    type: "",
    booth_fee: "",
    contact: "",
    remark: "",
    status: DEFAULT_EXHIBITION_DECISION_STATUS,
    description: "",
    link: "",
  });
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [coverFileId, setCoverFileId] = useState<number | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [attachmentFiles, setAttachmentFiles] = useState<File[]>([]);
  const [existingAttachmentIds, setExistingAttachmentIds] = useState<number[]>([]);

  const wasOpenRef = useRef(false);

  useEffect(() => {
    // 只在modal打开时初始化/重置表单数据，关闭时保留数据
    if (isOpen && !wasOpenRef.current) {
      // 首次打开Modal
      if (mode === "edit" && initialData) {
        setFormData({
          region: initialData.region || "",
          location: initialData.location || "",
          name: initialData.name || "",
          start_date: initialData.start_date ? initialData.start_date.split("T")[0] : "",
          end_date: initialData.end_date ? initialData.end_date.split("T")[0] : "",
          type: initialData.type || "",
          booth_fee: initialData.booth_fee || "",
          contact: initialData.contact || "",
          remark: initialData.remark || "",
          status: isExhibitionDecisionStatus(initialData.status)
            ? initialData.status
            : "",
          description: initialData.description || "",
          link: initialData.link || "",
        });
        setCoverFileId(initialData.cover_image_id ?? null);
        setExistingAttachmentIds(initialData.attachments?.map((a) => a.file_id) || []);
        if (initialData.cover_image_id) {
          fetchFileAsDataUrl(initialData.cover_image_id).then((url) => {
            if (url) setPreviewUrl(url);
          });
        }
      } else {
        // 新建模式，初始化空表单
        setFormData({
          region: "",
          location: "",
          name: "",
          start_date: "",
          end_date: "",
          type: "",
          booth_fee: "",
          contact: "",
          remark: "",
          status: DEFAULT_EXHIBITION_DECISION_STATUS,
          description: "",
          link: "",
        });
        setCoverImage(null);
        setCoverFileId(null);
        setPreviewUrl("");
        setAttachmentFiles([]);
        setExistingAttachmentIds([]);
      }
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, mode, initialData]);

   const handleSubmit = async (e: React.FormEvent) => {
     e.preventDefault();
     if (!formData.region || !formData.location || !formData.name) {
       pushNotification({ style: "error", title: t("common.requiredFields") });
       return;
     }
     if (!isExhibitionDecisionStatus(formData.status)) {
       pushNotification({ style: "error", title: t("common.requiredFields") });
       return;
     }
    setSubmitting(true);
    try {
      // Upload cover image first if new file selected
      let finalCoverId = coverFileId;
      if (coverImage) {
        const uploaded = await uploadFile(coverImage);
        finalCoverId = uploaded.id;
      }

      const attachmentIds: number[] = [];
      for (const file of attachmentFiles) {
        const uploaded = await uploadFile(file);
        attachmentIds.push(uploaded.id);
      }

      const allAttachmentIds = [...existingAttachmentIds, ...attachmentIds];

      const exhibitionInput = {
        region: formData.region,
        name: formData.name,
        location: formData.location,
        type: formData.type,
        booth_fee: formData.booth_fee,
        contact: formData.contact,
        remark: formData.remark,
        status: formData.status,
        description: formData.description,
        link: formData.link,
        start_date: formData.start_date || undefined,
        end_date: formData.end_date || undefined,
        cover_image_id: finalCoverId,
        attachment_ids: allAttachmentIds,
      };

      if (mode === "create") {
        await createExhibition(exhibitionInput);
      } else {
        await updateExhibition(initialData!.id, exhibitionInput, {
          updateCoverImage: coverImage != null || finalCoverId != null,
          replaceAttachments: true,
        });
      }
      pushNotification({
        style: "success",
        title: mode === "create" ? t("common.createSuccess") : t("common.updateSuccess"),
      });
      onSuccess();
      onClose();
    } catch {
      pushNotification({
        style: "error",
        title: mode === "create" ? t("common.createFailed") : t("common.updateFailed"),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={mode === "create" ? t("activities.modalCreate") : t("activities.modalEdit")}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center gap-2 rounded-xs text-sm font-medium whitespace-nowrap cursor-pointer transition-colors h-9 px-4 border border-control-border bg-control-bg hover:bg-control-bg-hover text-main active:scale-95"
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="inline-flex items-center justify-center gap-2 rounded-xs text-sm font-medium whitespace-nowrap cursor-pointer transition-colors h-9 px-4 bg-accent text-accent-text hover:bg-accent-hover disabled:opacity-50 active:scale-95"
          >
            {submitting
              ? t("common.submitting")
              : mode === "create"
                ? t("common.create")
                : t("common.update")}
          </button>
</>
      }
    >
       <form onSubmit={handleSubmit}>
         <div className="grid grid-cols-1 gap-y-4">
           <div>
             <label className="textlabel block">{t("activities.coverImage")}</label>
             <div className="mt-2 flex items-center gap-4">
               <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 border border-control-border rounded-xs text-sm bg-control-bg hover:bg-control-bg-hover text-control">
                 <ImageIcon className="w-4 h-4" />
                 {t("activities.chooseImage")}
                 <input
                   type="file"
                   accept="image/*"
                   className="hidden"
                   onChange={(e) => {
                     const file = e.target.files?.[0];
                     if (file) {
                       setCoverImage(file);
                       setPreviewUrl(URL.createObjectURL(file));
                     }
                   }}
                 />
               </label>
               {previewUrl && (
                 <NextImage src={previewUrl} alt={t("common.preview")} width={64} height={64} unoptimized className="w-16 h-16 object-cover rounded-xs border border-control-border" />
               )}
             </div>
           </div>
           <div>
             <label className="textlabel block">
               {t("activities.name")} <span className="text-error">*</span>
             </label>
             <input
               value={formData.name}
               onChange={(e) =>
                 setFormData({ ...formData, name: e.target.value })
               }
               placeholder={t("activities.placeholderName")}
               className="mt-2 w-full px-3 py-2 border border-control-border rounded-xs text-sm text-control bg-control-bg"
             />
           </div>
           <div>
             <label className="textlabel block">{t("activities.region")} <span className="text-error">*</span>
             </label>
             <input
               value={formData.region}
               onChange={(e) =>
                 setFormData({ ...formData, region: e.target.value })
               }
               placeholder={t("activities.placeholderRegion")}
               className="mt-2 w-full px-3 py-2 border border-control-border rounded-xs text-sm text-control bg-control-bg"
             />
           </div>
           <div>
             <label className="textlabel block">{t("activities.location")} <span className="text-error">*</span>
             </label>
             <input
               value={formData.location}
               onChange={(e) =>
                 setFormData({ ...formData, location: e.target.value })
               }
               placeholder={t("activities.placeholderLocation")}
               className="mt-2 w-full px-3 py-2 border border-control-border rounded-xs text-sm text-control bg-control-bg"
             />
           </div>
           <div>
            <label className="textlabel block">{t("activities.extraLink")}</label>
            <input
              value={formData.link}
              onChange={(e) =>
                setFormData({ ...formData, link: e.target.value })
              }
              placeholder="https://example.com"
              className="mt-2 w-full px-3 py-2 border border-control-border rounded-xs text-sm text-control bg-control-bg"
            />
          </div>
          <div className="grid grid-cols-2 gap-x-4">
            <div>
              <label className="textlabel block">{t("activities.startDate")}</label>
              <input
                type="date"
                value={formData.start_date}
                onChange={(e) =>
                  setFormData({ ...formData, start_date: e.target.value })
                }
                className="mt-2 w-full px-3 py-2 border border-control-border rounded-xs text-sm text-control bg-control-bg"
              />
            </div>
            <div>
              <label className="textlabel block">{t("activities.endDate")}</label>
              <input
                type="date"
                value={formData.end_date}
                onChange={(e) =>
                  setFormData({ ...formData, end_date: e.target.value })
                }
                className="mt-2 w-full px-3 py-2 border border-control-border rounded-xs text-sm text-control bg-control-bg"
              />
            </div>
          </div>
          
          <div>
            <label className="textlabel block">{t("activities.type")}</label>
            <input
              value={formData.type}
              onChange={(e) =>
                setFormData({ ...formData, type: e.target.value })
              }
              placeholder={t("activities.placeholderType")}
              className="mt-2 w-full px-3 py-2 border border-control-border rounded-xs text-sm text-control bg-control-bg"
            />
          </div>
          <div>
            <label className="textlabel block">{t("activities.boothFee")}</label>
            <input
              value={formData.booth_fee}
              onChange={(e) =>
                setFormData({ ...formData, booth_fee: e.target.value })
              }
              placeholder={t("activities.placeholderBoothFee")}
              className="mt-2 w-full px-3 py-2 border border-control-border rounded-xs text-sm text-control bg-control-bg"
            />
          </div>
          <div>
            <label className="textlabel block">{t("activities.contact")}</label>
            <input
              value={formData.contact}
              onChange={(e) =>
                setFormData({ ...formData, contact: e.target.value })
              }
              placeholder={t("activities.placeholderContact")}
              className="mt-2 w-full px-3 py-2 border border-control-border rounded-xs text-sm text-control bg-control-bg"
            />
          </div>
          <div>
            <label className="textlabel block">{t("activities.status")}</label>
            <div className="textlabel flex items-center gap-x-4 mt-2">
              {EXHIBITION_DECISION_STATUSES.map((code) => (
                <label key={code} className="flex items-center gap-x-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="status"
                    checked={formData.status === code}
                    onChange={() => setFormData({ ...formData, status: code })}
                  />
                  {t(`activities.decisionStatus.${code}`)}
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="textlabel block">{t("activities.remark")}</label>
            <textarea
              value={formData.remark}
              onChange={(e) =>
                setFormData({ ...formData, remark: e.target.value })
              }
              placeholder={t("activities.placeholderRemark")}
              rows={3}
              className="mt-2 w-full px-3 py-2 border border-control-border rounded-xs text-sm text-control bg-control-bg resize-none"
            />
          </div>
          <div>
            <label className="textlabel block">{t("activities.description")}</label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              placeholder={t("activities.placeholderDescription")}
              rows={3}
              className="mt-2 w-full px-3 py-2 border border-control-border rounded-xs text-sm text-control bg-control-bg resize-none"
            />
          </div>
          <div>
            <label className="textlabel block">{t("activities.attachments")}</label>
            <div className="mt-2">
              <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 border border-control-border rounded-xs text-sm bg-control-bg hover:bg-control-bg-hover text-control">
                <ImageIcon className="w-4 h-4" />
                {t("activities.addAttachment")}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    setAttachmentFiles((prev) => [...prev, ...files]);
                  }}
                />
              </label>
              {attachmentFiles.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {attachmentFiles.map((file, i) => (
                    <div key={i} className="relative">
                      <NextImage src={URL.createObjectURL(file)} alt="" width={48} height={48} unoptimized className="w-12 h-12 object-cover rounded-xs border border-control-border" />
                      <button
                        type="button"
                        onClick={() => setAttachmentFiles((prev) => prev.filter((_, idx) => idx !== i))}
                        className="absolute -top-1 -right-1 w-4 h-4 bg-error text-white rounded-full text-xs flex items-center justify-center"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </form>
</Modal>
  );
}

export default function ActivitiesPage() {
  const { t } = useI18n();
  const [searchQuery, setSearchQuery] = useState("");
  const [data, setData] = useState<Exhibition[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editTarget, setEditTarget] = useState<Exhibition | null>(null);
  const [, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Exhibition | null>(null);
  const { pushNotification } = useToast();
  const [showFilter, setShowFilter] = useState(false);
  const [selectedRegions, setSelectedRegions] = useState<string[]>([]);
  const [selectedTimePhases, setSelectedTimePhases] = useState<ActivityTimePhase[]>([
    ...DEFAULT_ACTIVITY_TIME_FILTER,
  ]);
  const [currentPage, setCurrentPage] = useState(1);
  const ROWS_PER_PAGE = 15;
  const [detailExhibition, setDetailExhibition] = useState<Exhibition | null>(null);
  const [cachedDetailExhibition, setCachedDetailExhibition] = useState<Exhibition | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // 当 detailExhibition 打开时，缓存数据以避免关闭动画时出现空 modal
  useEffect(() => {
    if (detailExhibition) {
      setCachedDetailExhibition(detailExhibition);
    }
  }, [detailExhibition]);

  useEffect(() => {
    let cancelled = false;
    async function fetchExhibitions() {
      try {
        const exhibitions = await listExhibitions();
        setData(exhibitions);
        pushNotification({
          style: "success",
          title: t("common.syncSuccess"),
        });
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : t("common.unknownError"));
        pushNotification({
          style: "error",
          title: t("common.syncFailed"),
          description: t("common.backendUnavailable"),
        });
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    fetchExhibitions();
    return () => {
      cancelled = true;
    };
  }, [pushNotification, t]);

  const filteredData = data.filter((e) => {
    const timePhase = getActivityTimePhase(e.start_date, e.end_date);
    return (
      (e.name.includes(searchQuery) ||
        e.location.includes(searchQuery) ||
        e.status.includes(searchQuery)) &&
      (selectedRegions.length === 0 || selectedRegions.includes(e.region)) &&
      (selectedTimePhases.length === 0 ||
        (timePhase !== null && selectedTimePhases.includes(timePhase)))
    );
  });

  const toggleRegion = (region: string) => {
    setSelectedRegions((prev) =>
      prev.includes(region) ? prev.filter((r) => r !== region) : [...prev, region]
    );
  };

  const toggleTimePhase = (phase: ActivityTimePhase) => {
    setSelectedTimePhases((prev) =>
      prev.includes(phase) ? prev.filter((s) => s !== phase) : [...prev, phase],
    );
  };

  const filterCount = filterSelectionCount(selectedTimePhases, selectedRegions);

  const allRegions = Array.from(new Set(data.map((e) => e.region).filter(Boolean))).sort();
  const totalPages = Math.ceil(filteredData.length / ROWS_PER_PAGE);
  const paginatedData = filteredData.slice((currentPage - 1) * ROWS_PER_PAGE, currentPage * ROWS_PER_PAGE);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full relative">
        <LoadingOverlay />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full -mx-4 -mt-4">
<div className="px-4 pt-4 pb-4 flex items-center justify-between gap-x-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-control-light" />
           <input
             type="text"
             placeholder={t("activities.searchPlaceholder")}
             value={searchQuery}
             onChange={(e) => setSearchQuery(e.target.value)}
             className="w-full pl-9 pr-4 py-2 border border-control-border rounded-xs text-sm text-control bg-control-bg"
           />
        </div>
        <div className="flex items-center gap-x-3">
          <button
            className="inline-flex items-center justify-center gap-2 rounded-xs text-sm font-medium whitespace-nowrap cursor-pointer transition-colors focus:outline-hidden h-9 px-4 border border-control-border bg-control-bg hover:bg-control-bg-hover text-main active:scale-95"
            onClick={() => setShowFilter(true)}
          >
            <SlidersHorizontal className="w-4 h-4" />
            {filterCount > 0
              ? t("activities.filterWithCount", { count: filterCount })
              : t("common.filter")}
          </button>
          <button
            className="inline-flex items-center justify-center gap-2 rounded-xs text-sm font-medium whitespace-nowrap cursor-pointer transition-colors focus:outline-hidden h-9 px-4 bg-accent text-accent-text hover:bg-accent-hover active:scale-95"
            onClick={() => setShowCreateModal(true)}
          >
            <Plus className="w-4 h-4" />
            {t("activities.create")}
          </button>
        </div>
      </div>

      <FilterModal
        isOpen={showFilter}
        onClose={() => setShowFilter(false)}
        title={t("common.filter")}
        onClear={() => {
          setSelectedRegions([]);
          setSelectedTimePhases([...DEFAULT_ACTIVITY_TIME_FILTER]);
        }}
        onConfirm={() => setShowFilter(false)}
        hasSelection={filterCount || undefined}
      >
        <div className="space-y-4">
          <div>
            <div className="text-xs font-medium text-control mb-2">
              {t("activities.filterTimePhase")}
            </div>
            <div className="flex flex-wrap gap-2">
              {ACTIVITY_TIME_PHASES.map((phase) => (
                <button
                  key={phase}
                  onClick={() => toggleTimePhase(phase)}
                  className={`px-3 py-1.5 rounded-xs text-sm font-medium border transition-colors active:scale-95 ${
                    selectedTimePhases.includes(phase)
                      ? "border-accent bg-accent text-accent-text"
                      : "border-control-border bg-control-bg text-control hover:bg-control-bg-hover"
                  }`}
                >
                  {t(`activities.timePhase.${phase}`)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-control mb-2">
              {t("activities.filterRegion")}
            </div>
            <div className="flex flex-wrap gap-2">
              {allRegions.map((region) => (
                <button
                  key={region}
                  onClick={() => toggleRegion(region)}
                  className={`px-3 py-1.5 rounded-xs text-sm font-medium border transition-colors active:scale-95 ${
                    selectedRegions.includes(region)
                      ? "border-accent bg-accent text-accent-text"
                      : "border-control-border bg-control-bg text-control hover:bg-control-bg-hover"
                  }`}
                >
                  {region}
                </button>
              ))}
            </div>
          </div>
        </div>
      </FilterModal>

      {/* 移动端 Card 布局 */}
      <div className="flex-1 overflow-auto p-2 sm:hidden">
        <div className="grid grid-cols-1 gap-4">
          {filteredData.map((e) => {
            const timePhase = getActivityTimePhase(e.start_date, e.end_date);
            const boothFeeMatch = e.booth_fee?.match(/\d+/);
            const boothFee = boothFeeMatch
              ? t("activities.boothFeeLabel", { amount: boothFeeMatch[0] })
              : null;
            
            return (
              <div
                key={e.id}
                className="relative border border-block-border rounded-xs bg-white p-4 hover:shadow-sm transition-shadow cursor-pointer"
                onClick={() => setDetailExhibition(e)}
              >
                {createdToday(e.created_at) && (
                  <div className="absolute top-2 right-2">
                    <ActionDropdown
                      actions={[
                        {
                          label: t("common.edit"),
                          onClick: () => setEditTarget(e),
                        },
                        {
                          label: t("common.delete"),
                          danger: true,
                          onClick: () => setDeleteTarget(e),
                        },
                      ]}
                    />
                  </div>
                )}
                
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  {timePhase && <TimePhaseBadge phase={timePhase} />}
                  <StatusBadge status={e.status} />
                  {e.type && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700">
                      {e.type}
                    </span>
                  )}
                </div>
                
                <h3 className="text-base font-medium text-main mb-3 pr-8">{e.name}</h3>
                
                <div className="space-y-1.5 text-sm">
                  <p className="text-control">
                    {e.region}{e.location ? ` · ${e.location}` : ""}
                  </p>
                  
                  {boothFee && (
                    <p className="text-control">{boothFee}</p>
                  )}
                  
                  {e.contact && (
                    <p className="text-control">{e.contact}</p>
                  )}
                  
                  <p className="text-control">
                    {formatDate(e.start_date)} - {formatDate(e.end_date)}
                  </p>
                  
                  {e.remark && (
                    <div className="pt-2 border-t border-block-border">
                      <p className="text-control-light text-xs line-clamp-2">{e.remark}</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 桌面端 Table 布局 */}
      <div className="hidden sm:block flex-1 overflow-auto">
        <div className="min-w-[900px]">
          <table className="w-full text-sm">
            <thead className="bg-control-bg sticky top-0">
              <tr className="border-b border-block-border">
                <th className="px-4 py-3 text-left text-sm font-medium text-main whitespace-nowrap">{t("activities.colName")}</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-main whitespace-nowrap">{t("activities.colRegion")}</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-main whitespace-nowrap">{t("activities.colDate")}</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-main whitespace-nowrap">{t("activities.colType")}</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-main whitespace-nowrap">{t("activities.colStatus")}</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-main whitespace-nowrap">{t("activities.colRemark")}</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-main whitespace-nowrap w-10"></th>
              </tr>
            </thead>
            <tbody>
              {paginatedData.map((e, idx) => {
                const timePhase = getActivityTimePhase(e.start_date, e.end_date);
                return (
<tr
                    key={e.id}
                    className={idx % 2 === 1 ? "border-b border-block-border bg-control-bg/50 group" : "border-b border-block-border group"}
                  >
                    <td className="px-4 py-3 text-control whitespace-nowrap cursor-pointer" onClick={() => setDetailExhibition(e)}>
                      {timePhase && (
                        <span className="mr-2 inline-block">
                          <TimePhaseBadge phase={timePhase} />
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        {e.name}
                        <LinkIcon className="w-3.5 h-3.5 text-accent cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity ml-1 align-middle" />
                      </span>
                    </td>
                    <td className="px-4 py-3 text-control whitespace-nowrap">
                      {e.region}{e.location ? ` · ${e.location}` : ""}
                    </td>
                    <td className="px-4 py-3 text-control whitespace-nowrap">
                      {formatDate(e.start_date)} - {formatDate(e.end_date)}
                    </td>
                    <td className="px-4 py-3 text-control whitespace-nowrap">{e.type || "-"}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge status={e.status} />
                    </td>
                    <td className="px-4 py-3 text-control max-w-xs">
                      {e.remark ? (e.remark.length > 20 ? e.remark.slice(0, 20) + "..." : e.remark) : "-"}
                    </td>
                    <td className="px-4 py-3">
                      {createdToday(e.created_at) && (
                        <ActionDropdown
                          actions={[
                            {
                              label: t("common.edit"),
                              onClick: () => setEditTarget(e),
                            },
                            {
                              label: t("common.delete"),
                              danger: true,
                              onClick: () => setDeleteTarget(e),
                            },
                          ]}
                        />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 py-4 border-t border-block-border">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 border border-control-border rounded-xs text-sm bg-control-bg hover:bg-control-bg-hover disabled:opacity-50 active:scale-95"
              >
                {t("common.previousPage")}
              </button>
              <span className="text-sm text-control">
                {currentPage} / {totalPages}
              </span>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1 border border-control-border rounded-xs text-sm bg-control-bg hover:bg-control-bg-hover disabled:opacity-50 active:scale-95"
              >
                {t("common.nextPage")}
              </button>
            </div>
          )}
        </div>
      </div>
      <ExhibitionModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => {
          const refreshData = async () => {
            try {
              const exhibitions = await listExhibitions();
              setData(exhibitions);
            } catch (err) {
              console.error("Failed to refresh:", err);
            }
          };
          refreshData();
        }}
        mode="create"
      />
      <ConfirmModal
        isOpen={!!deleteTarget}
        title={t("common.confirmDelete")}
        description={t("common.confirmDeleteDescription", {
          name: deleteTarget?.name ?? "",
        })}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await deleteExhibition(deleteTarget.id);
            pushNotification({ style: "success", title: t("common.deleteSuccess") });
            const exhibitions = await listExhibitions();
            setData(exhibitions);
          } catch {
            pushNotification({ style: "error", title: t("common.deleteFailed") });
          }
          setDeleteTarget(null);
        }}
        danger
      />
      <ExhibitionModal
        isOpen={!!editTarget}
        onClose={() => setEditTarget(null)}
        onSuccess={() => {
          const refreshData = async () => {
            try {
              const exhibitions = await listExhibitions();
              setData(exhibitions);
            } catch (err) {
              console.error("Failed to refresh:", err);
            }
          };
          refreshData();
        }}
        mode="edit"
        initialData={editTarget!}
      />
      <Modal
        isOpen={!!detailExhibition}
        onClose={() => setDetailExhibition(null)}
        title={t("activities.detailTitle")}
      >
        <div className="space-y-4">
          {cachedDetailExhibition && (
            <ExhibitionCoverImage
              exhibition={cachedDetailExhibition}
              onLightbox={setLightboxImage}
            />
          )}
          <div>
            <h3 className="text-lg font-medium text-main">{cachedDetailExhibition?.name}</h3>
            {cachedDetailExhibition?.link && (
              <a
                href={cachedDetailExhibition.link}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-accent hover:underline flex items-center gap-1 mt-1 cursor-pointer"
              >
                <LinkIcon className="w-3.5 h-3.5" />
                {cachedDetailExhibition.link}
              </a>
            )}
          </div>
          {cachedDetailExhibition?.description && (
            <div>
              <label className="textlabel block mb-1">{t("activities.description")}</label>
              <p className="text-sm text-control whitespace-pre-wrap">{cachedDetailExhibition.description}</p>
            </div>
          )}
          {cachedDetailExhibition?.booth_fee && (
            <div>
              <label className="textlabel block mb-1">{t("activities.boothFee")}</label>
              <p className="text-sm text-control">{cachedDetailExhibition.booth_fee}</p>
            </div>
          )}
          {cachedDetailExhibition?.contact && (
            <div>
              <label className="textlabel block mb-1">{t("activities.contact")}</label>
              <p className="text-sm text-control">{cachedDetailExhibition.contact}</p>
            </div>
          )}
          {cachedDetailExhibition?.remark && (
            <div>
              <label className="textlabel block mb-1">{t("activities.remark")}</label>
              <p className="text-sm text-control whitespace-pre-wrap">{cachedDetailExhibition.remark}</p>
            </div>
          )}
        </div>
      </Modal>
      {/* 图片全屏预览 */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 cursor-pointer"
          onClick={() => setLightboxImage(null)}
        >
          <NextImage
            src={lightboxImage}
            alt={t("common.preview")}
            width={1600}
            height={1200}
            unoptimized
            className="max-w-[90vw] max-h-[90vh] object-contain"
          />
          <button
            className="absolute top-4 right-4 p-2 text-white hover:bg-white/20 rounded-full transition-colors cursor-pointer"
            onClick={() => setLightboxImage(null)}
          >
            <X className="w-6 h-6" />
          </button>
        </div>
      )}
    </div>
  );
}