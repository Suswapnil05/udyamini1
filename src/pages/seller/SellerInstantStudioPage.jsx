import { useEffect, useState } from 'react'
import {
  Camera,
  CheckCircle2,
  Download,
  ImagePlus,
  Info,
  RotateCw,
  Save,
  Sparkles,
  Tag,
  Trash2,
  Wand2,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { readAllSellerProducts } from '../../data/sellerProductsData'
import { useActiveSellerWorkspace } from '../../hooks/useActiveSellerWorkspace'
import { useLanguage } from '../../hooks/useLanguage'
import {
  attachStudioImageToProduct,
  deleteStudioAssetOrProject,
  fetchStudioProjectsForShg,
  invokeInstantStudioAi,
  saveStudioProjectAndAssets,
} from '../../services/instantStudioService'
import { fetchSellerProductsForShg } from '../../services/sellerBackendService'
import {
  CATALOG_FORMATS,
  renderStudioCanvasImage,
  STUDIO_STYLE_PRESETS,
  validateStudioUploadFile,
} from '../../utils/studioImageProcessing'

/**
 * Instant Studio AI (/seller/instant-studio)
 * Mobile camera/gallery upload, non-destructive Canvas enhancement, catalog resizing,
 * Edge Function AI copy/image calls with transparent configuration status, and Saved Projects.
 */
export function SellerInstantStudioPage() {
  const { language, t } = useLanguage()
  const isOr = language === 'or'
  const { useBackend, user, activeAppId, activeShgId } = useActiveSellerWorkspace()
  const shgScopeId = activeShgId || activeAppId || 'local'

  const [uploads, setUploads] = useState([]) // [{ id, file, previewUrl, name }]
  const [selectedUploadId, setSelectedUploadId] = useState('')
  const [uploadError, setUploadError] = useState('')

  const [rotation, setRotation] = useState(0)
  const [brightness, setBrightness] = useState(100)
  const [contrast, setContrast] = useState(102)
  const [sharpness, setSharpness] = useState(10)
  const [formatId, setFormatId] = useState('catalog_square')
  const [presetId, setPresetId] = useState('white_studio')
  const [processedPreview, setProcessedPreview] = useState(null) // { blob, dataUrl, width, height }
  const [processingCanvas, setProcessingCanvas] = useState(false)

  const [aiStatusNote, setAiStatusNote] = useState('')
  const [copyHint, setCopyHint] = useState({
    productHint: '',
    categoryHint: '',
    sellerIngredients: '',
    packagingInput: '',
  })
  const [generatedCopy, setGeneratedCopy] = useState(null)
  const [copyApproved, setCopyApproved] = useState(false)
  const [generatingCopy, setGeneratingCopy] = useState(false)

  const [projects, setProjects] = useState([])
  const [products, setProducts] = useState([])
  const [attachProductId, setAttachProductId] = useState('')
  const [projectTitle, setProjectTitle] = useState('')
  const [savingProject, setSavingProject] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([
      fetchStudioProjectsForShg(shgScopeId),
      useBackend && activeShgId ? fetchSellerProductsForShg(activeShgId) : Promise.resolve(readAllSellerProducts()),
    ]).then(([projList, prodList]) => {
      if (!active) return
      setProjects(projList)
      setProducts(prodList)
      if (prodList[0]?.id) setAttachProductId(prodList[0].id)
    })
    return () => {
      active = false
    }
  }, [shgScopeId, useBackend, activeShgId])

  const activeUpload = uploads.find((u) => u.id === selectedUploadId) || uploads[0] || null

  const handleFilesAdded = (event) => {
    const files = Array.from(event.target.files || [])
    if (files.length === 0) return
    let firstErr = ''
    const next = []
    for (const file of files) {
      const check = validateStudioUploadFile(file)
      if (!check.valid) {
        firstErr = check.error
        continue
      }
      next.push({
        id: `up-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        file,
        name: file.name,
        previewUrl: URL.createObjectURL(file),
      })
    }
    setUploadError(firstErr)
    if (next.length > 0) {
      setUploads((prev) => [...prev, ...next])
      if (!selectedUploadId) setSelectedUploadId(next[0].id)
      setProcessedPreview(null)
    }
    event.target.value = ''
  }

  const handleRemoveUpload = (id) => {
    setUploads((prev) => {
      const target = prev.find((u) => u.id === id)
      if (target?.previewUrl?.startsWith('blob:')) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((u) => u.id !== id)
    })
    if (selectedUploadId === id) {
      setSelectedUploadId('')
      setProcessedPreview(null)
    }
  }

  const handleApplyStudioEdit = async () => {
    if (!activeUpload) return
    setProcessingCanvas(true)
    setSaveMessage('')
    try {
      const out = await renderStudioCanvasImage({
        imageSrc: activeUpload.previewUrl,
        rotation,
        brightness,
        contrast,
        sharpness,
        formatId,
        presetId,
      })
      setProcessedPreview(out)
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to process image.')
    } finally {
      setProcessingCanvas(false)
    }
  }

  const handleRequestAiImage = async (op) => {
    setAiStatusNote('')
    const res = await invokeInstantStudioAi({ operation: 'process_image', productHint: op })
    if (!res.ok) {
      setAiStatusNote(
        res.reason ||
          'AI image-generation provider credentials are not configured. Local Studio Canvas editing remains active.'
      )
    }
  }

  const handleGenerateCopy = async () => {
    setGeneratingCopy(true)
    setAiStatusNote('')
    setCopyApproved(false)
    const res = await invokeInstantStudioAi({
      operation: 'generate_copy',
      ...copyHint,
    })
    setGeneratingCopy(false)
    if (res?.ok && res?.copy) {
      setGeneratedCopy(res.copy)
    } else {
      setAiStatusNote(
        res?.reason ||
          'AI text provider is not configured on the Edge Function. You can still edit product details directly below.'
      )
    }
  }

  const handleSaveProject = async () => {
    if (!activeUpload || !processedPreview) return
    setSavingProject(true)
    setSaveMessage('')
    const res = await saveStudioProjectAndAssets({
      userId: user?.id,
      shgId: shgScopeId,
      title: projectTitle || copyHint.productHint || activeUpload.name,
      operationType: formatId === 'original' ? 'image_enhancement' : 'catalog_resize',
      stylePreset: presetId,
      originalFile: activeUpload.file,
      originalPreviewUrl: activeUpload.previewUrl,
      processedBlob: processedPreview.blob,
      processedDataUrl: processedPreview.dataUrl,
      assetRole: formatId === 'original' ? 'generated' : formatId,
      width: processedPreview.width,
      height: processedPreview.height,
      productId: attachProductId || null,
      generatedCopy: copyApproved && generatedCopy ? generatedCopy : {},
      approvalStatus: 'approved',
    })
    setSavingProject(false)
    if (res.ok) {
      const updated = await fetchStudioProjectsForShg(shgScopeId)
      setProjects(updated)
      setSaveMessage(t('is_msg_saved'))
    } else {
      setSaveMessage(res.error || 'Failed to save studio project.')
    }
  }

  const handleAttachToProduct = async (asset) => {
    if (!attachProductId || !asset?.storagePath) return
    const res = await attachStudioImageToProduct({
      shgId: activeShgId,
      productId: attachProductId,
      storagePath: asset.storagePath,
      altText: projectTitle || 'Studio Product Image',
    })
    setSaveMessage(res.ok ? t('is_msg_attached') : res.error || 'Attach failed')
  }

  const handleDeleteAsset = async (projectId, assetId) => {
    await deleteStudioAssetOrProject({ shgId: shgScopeId, projectId, assetId })
    const updated = await fetchStudioProjectsForShg(shgScopeId)
    setProjects(updated)
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-gutter-md border-b border-outline-variant">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold">
            <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('is_badge')}</span>
          </span>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-on-surface">
            {t('sb_instant_studio')}
          </h1>
          <p className="text-sm sm:text-base text-on-surface-variant max-w-2xl">
            {t('is_subtitle')}
          </p>
        </div>

        <Link
          to="/seller/instant-studio/labels"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-secondary text-on-secondary hover:opacity-90 font-label text-sm shrink-0"
        >
          <Tag className="w-4 h-4" aria-hidden="true" />
          <span>{t('is_open_labels')}</span>
        </Link>
      </div>

      {aiStatusNote ? (
        <div
          role="status"
          className="rounded-xl border border-mustard bg-tertiary-container/50 px-4 py-3 flex items-start gap-2.5 text-xs text-on-tertiary-container"
        >
          <Info className="w-4 h-4 text-tertiary shrink-0 mt-0.5" aria-hidden="true" />
          <span>{aiStatusNote}</span>
        </div>
      ) : null}

      {saveMessage ? (
        <div
          role="status"
          className="rounded-xl border border-primary/40 bg-primary-container/30 px-4 py-3 text-xs font-medium text-on-surface"
        >
          {saveMessage}
        </div>
      ) : null}

      {/* SECTION 1: Mobile Photo Upload & Gallery */}
      <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm">
        <div className="border-b border-outline-variant pb-3">
          <h2 className="font-headline font-semibold text-xl text-on-surface">
            {t('is_sec_upload')}
          </h2>
          <p className="text-xs text-on-surface-variant">{t('is_sec_upload_sub')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor="studio-camera-input"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary hover:opacity-90 font-label text-sm cursor-pointer"
          >
            <Camera className="w-4 h-4" aria-hidden="true" />
            <span>{t('is_btn_camera')}</span>
          </label>
          <input
            id="studio-camera-input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            onChange={handleFilesAdded}
            className="sr-only"
          />

          <label
            htmlFor="studio-gallery-input"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-primary text-primary hover:bg-surface-container font-label text-sm cursor-pointer"
          >
            <ImagePlus className="w-4 h-4" aria-hidden="true" />
            <span>{t('is_btn_gallery')}</span>
          </label>
          <input
            id="studio-gallery-input"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFilesAdded}
            className="sr-only"
          />

          {uploadError ? <span className="text-xs text-error font-medium">{uploadError}</span> : null}
        </div>

        {uploads.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {uploads.map((up) => {
              const isSelected = activeUpload?.id === up.id
              return (
                <div
                  key={up.id}
                  className={`rounded-xl border overflow-hidden bg-surface-container-low ${
                    isSelected ? 'border-2 border-primary' : 'border-outline-variant'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedUploadId(up.id)
                      setProcessedPreview(null)
                    }}
                    className="block w-full h-28 overflow-hidden cursor-pointer"
                  >
                    <img src={up.previewUrl} alt={up.name} className="w-full h-full object-cover" />
                  </button>
                  <div className="p-2 flex items-center justify-between gap-1 text-[11px]">
                    <span className="truncate">{up.name}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveUpload(up.id)}
                      aria-label={`Remove ${up.name}`}
                      className="text-secondary hover:text-error cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        ) : null}
      </section>

      {/* SECTION 2: Studio Enhancement, Format & Before/After Comparison */}
      <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant pb-3">
          <div>
            <h2 className="font-headline font-semibold text-xl text-on-surface">
              {t('is_sec_studio_tools')}
            </h2>
            <p className="text-xs text-on-surface-variant">{t('is_sec_studio_tools_sub')}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleRequestAiImage('background_removal')}
            >
              {t('is_btn_ai_bg_remove')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleRequestAiImage('studio_photography')}
            >
              {t('is_btn_ai_studio')}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
          {/* Controls */}
          <div className="lg:col-span-5 space-y-3">
            <div>
              <label htmlFor="studio-preset" className="block text-xs font-semibold mb-1">
                {t('is_field_backdrop')}
              </label>
              <select
                id="studio-preset"
                value={presetId}
                onChange={(e) => setPresetId(e.target.value)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
              >
                {STUDIO_STYLE_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {isOr ? p.labelOr : p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="studio-format" className="block text-xs font-semibold mb-1">
                {t('is_field_format')}
              </label>
              <select
                id="studio-format"
                value={formatId}
                onChange={(e) => setFormatId(e.target.value)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
              >
                {CATALOG_FORMATS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {isOr ? f.labelOr : f.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="text-xs">
                <span className="block font-semibold mb-1">{t('is_brightness')} ({brightness}%)</span>
                <input
                  type="range"
                  min="70"
                  max="140"
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="w-full accent-primary"
                />
              </label>
              <label className="text-xs">
                <span className="block font-semibold mb-1">{t('is_contrast')} ({contrast}%)</span>
                <input
                  type="range"
                  min="80"
                  max="140"
                  value={contrast}
                  onChange={(e) => setContrast(Number(e.target.value))}
                  className="w-full accent-primary"
                />
              </label>
              <label className="text-xs">
                <span className="block font-semibold mb-1">{t('is_sharpness')} ({sharpness})</span>
                <input
                  type="range"
                  min="0"
                  max="40"
                  value={sharpness}
                  onChange={(e) => setSharpness(Number(e.target.value))}
                  className="w-full accent-primary"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="gap-1.5"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>{t('is_btn_rotate')} ({rotation}°)</span>
              </Button>
              <Button
                type="button"
                variant="primary"
                size="md"
                disabled={!activeUpload || processingCanvas}
                onClick={handleApplyStudioEdit}
                className="flex-1"
              >
                {processingCanvas ? t('is_processing') : t('is_btn_apply_studio')}
              </Button>
            </div>

            {processedPreview ? (
              <div className="pt-2 border-t border-outline-variant space-y-2">
                <input
                  type="text"
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  placeholder={isOr ? 'ପ୍ରୋଜେକ୍ଟ ନାମ' : 'Studio project title'}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
                />
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  disabled={savingProject}
                  onClick={handleSaveProject}
                  className="w-full gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingProject ? t('pdem_saving') : t('is_btn_approve_save')}</span>
                </Button>
              </div>
            ) : null}
          </div>

          {/* Before / After Comparison */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-outline-variant bg-surface-container-low p-3 space-y-2">
              <span className="text-xs font-semibold text-on-surface-variant">{t('is_original_photo')}</span>
              <div className="aspect-square rounded-lg bg-surface overflow-hidden flex items-center justify-center">
                {activeUpload ? (
                  <img
                    src={activeUpload.previewUrl}
                    alt="Original upload"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-on-surface-variant">{t('is_upload_prompt')}</span>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-primary/50 bg-surface-container-low p-3 space-y-2">
              <span className="text-xs font-semibold text-primary">{t('is_studio_output')}</span>
              <div className="aspect-square rounded-lg bg-surface overflow-hidden flex items-center justify-center">
                {processedPreview ? (
                  <img
                    src={processedPreview.dataUrl}
                    alt="Studio processed preview"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-on-surface-variant">{t('is_preview_prompt')}</span>
                )}
              </div>
              {processedPreview ? (
                <div className="flex items-center justify-between text-[11px] text-on-surface-variant">
                  <span>
                    {processedPreview.width} × {processedPreview.height} px
                  </span>
                  <a
                    href={processedPreview.dataUrl}
                    download={`udyamini-studio-${formatId}.png`}
                    className="inline-flex items-center gap-1 text-primary font-semibold hover:underline"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PNG</span>
                  </a>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: AI Product Information Generator */}
      <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm">
        <div className="border-b border-outline-variant pb-3">
          <h2 className="font-headline font-semibold text-xl text-on-surface">
            {t('is_sec_copy_gen')}
          </h2>
          <p className="text-xs text-on-surface-variant">{t('is_sec_copy_gen_sub')}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            type="text"
            value={copyHint.productHint}
            onChange={(e) => setCopyHint({ ...copyHint, productHint: e.target.value })}
            placeholder={isOr ? 'ସାମଗ୍ରୀ ନାମ / ଧାରଣା' : 'Product name / type (e.g. Sesame Arisa Pitha)'}
            className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={copyHint.categoryHint}
            onChange={(e) => setCopyHint({ ...copyHint, categoryHint: e.target.value })}
            placeholder={isOr ? 'ବର୍ଗ (ଯଥା: ପିଠା, ପଟ୍ଟଚିତ୍ର)' : 'Category (e.g. Traditional Pitha, Pattachitra)'}
            className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={copyHint.sellerIngredients}
            onChange={(e) => setCopyHint({ ...copyHint, sellerIngredients: e.target.value })}
            placeholder={
              isOr
                ? 'ପ୍ରକୃତ ଉପାଦାନ (କେବଳ ଯାଞ୍ଚିତ)'
                : 'Verified ingredients / materials ONLY (never invented by AI)'
            }
            className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={copyHint.packagingInput}
            onChange={(e) => setCopyHint({ ...copyHint, packagingInput: e.target.value })}
            placeholder={isOr ? 'ପ୍ୟାକେଜିଂ ବିବରଣୀ' : 'Packaging details (e.g. 500g sealed kraft box)'}
            className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
          />
        </div>

        <Button
          type="button"
          variant="primary"
          size="md"
          disabled={generatingCopy || !copyHint.productHint.trim()}
          onClick={handleGenerateCopy}
          className="gap-1.5"
        >
          <Sparkles className="w-4 h-4" />
          <span>{generatingCopy ? t('is_processing') : t('is_btn_gen_copy')}</span>
        </Button>

        {generatedCopy ? (
          <div className="rounded-xl border border-primary/40 bg-surface-container-low p-4 space-y-2 text-sm">
            <div className="font-semibold text-on-surface">
              {generatedCopy.titleEn} / {generatedCopy.titleOr}
            </div>
            <p className="text-on-surface-variant">{generatedCopy.detailedDesc || generatedCopy.shortDesc}</p>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-primary pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={copyApproved}
                onChange={(e) => setCopyApproved(e.target.checked)}
                className="accent-primary"
              />
              <span>{t('is_approve_copy_checkbox')}</span>
            </label>
          </div>
        ) : null}
      </section>

      {/* SECTION 4: My Studio Projects & Saved Images */}
      <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant pb-3">
          <div>
            <h2 className="font-headline font-semibold text-xl text-on-surface">
              {t('is_sec_projects')}
            </h2>
            <p className="text-xs text-on-surface-variant">{t('is_sec_projects_sub')}</p>
          </div>
          {products.length > 0 ? (
            <select
              aria-label="Target product to attach image"
              value={attachProductId}
              onChange={(e) => setAttachProductId(e.target.value)}
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1.5 text-xs"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nameEn}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        {projects.length === 0 ? (
          <p className="text-sm text-on-surface-variant">{t('is_no_projects')}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((proj) => {
              const genAsset = proj.assets?.find((a) => a.role !== 'original') || proj.assets?.[0]
              return (
                <article
                  key={proj.id}
                  className="rounded-xl border border-outline-variant bg-surface-container-low p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-title font-semibold text-sm text-on-surface truncate">
                      {proj.title}
                    </h3>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container text-[10px] font-semibold">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{proj.approvalStatus}</span>
                    </span>
                  </div>

                  {genAsset ? (
                    <div className="aspect-[4/3] rounded-lg bg-surface overflow-hidden">
                      <img
                        src={genAsset.publicUrl}
                        alt={proj.title}
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                    {genAsset ? (
                      <>
                        <a
                          href={genAsset.publicUrl}
                          download={`${proj.title || 'studio'}.png`}
                          className="inline-flex items-center gap-1 text-primary font-semibold hover:underline"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>{isOr ? 'ଡାଉନଲୋଡ୍' : 'Download'}</span>
                        </a>
                        {useBackend && attachProductId ? (
                          <button
                            type="button"
                            onClick={() => handleAttachToProduct(genAsset)}
                            className="px-2 py-1 rounded border border-primary text-primary hover:bg-primary hover:text-on-primary text-[11px] font-semibold cursor-pointer"
                          >
                            {t('is_btn_attach_product')}
                          </button>
                        ) : null}
                      </>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => handleDeleteAsset(proj.id, null)}
                      aria-label={`Delete project ${proj.title}`}
                      className="text-secondary hover:text-error cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
