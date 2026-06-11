'use client'

import { useCallback, useId, useMemo, useRef, useState } from 'react'

import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

import {
  AuiIf,
  AssistantRuntimeProvider,
  ComposerPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
  type ChatModelAdapter,
  type ThreadMessage,
  useLocalRuntime,
  useComposerRuntime,
  useComposer
} from '@assistant-ui/react'

import { aiChatService } from '@/services/aiChat.service'

type ProductChatWidgetProps = {
  productId?: number
}

const isTextPart = (part: unknown): part is { type: 'text'; text: string } => {
  return (
    typeof part === 'object' &&
    part !== null &&
    (part as Record<string, unknown>).type === 'text' &&
    typeof (part as Record<string, unknown>).text === 'string'
  )
}

const extractLastUserText = (messages: readonly ThreadMessage[]): string => {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i]

    if (msg.role !== 'user') continue

    const texts = msg.content
      .filter(isTextPart)
      .map(part => part.text.trim())
      .filter(Boolean)

    if (texts.length > 0) {
      return texts.join('\n')
    }
  }

  return ''
}

/* ─── Custom Send / Cancel Button ─── */
function CustomSendButton({
  hasImage,
  isAiResponding,
  onCancel
}: {
  hasImage: boolean
  isAiResponding: boolean
  onCancel: () => void
}) {
  const composerRuntime = useComposerRuntime()
  const isEmpty = useComposer(s => !s.text.trim())

  // Khi AI đang phản hồi → hiển thị nút Cancel
  if (isAiResponding) {
    return (
      <button
        type='button'
        onClick={onCancel}
        className='inline-flex h-10 w-10 items-center justify-center rounded-lg bg-red text-white transition hover:bg-red/80 animate-pulse'
        aria-label='Huỷ yêu cầu'
      >
        <svg
          xmlns='http://www.w3.org/2000/svg'
          viewBox='0 0 24 24'
          className='h-4 w-4'
          fill='currentColor'
          aria-hidden='true'
        >
          <rect x='6' y='6' width='12' height='12' rx='2' />
        </svg>
        <span className='sr-only'>Huỷ</span>
      </button>
    )
  }

  const disabled = isEmpty && !hasImage

  const handleClick = () => {
    if (isEmpty && hasImage) {
      // Inject placeholder text so the library creates a valid user message
      composerRuntime.setText('📷 Tìm sản phẩm tương tự bằng ảnh')
    }

    composerRuntime.send()
  }

  return (
    <button
      type='button'
      disabled={disabled}
      onClick={handleClick}
      className='inline-flex h-10 w-10 items-center justify-center rounded-lg bg-blue text-white transition hover:bg-blue-dark disabled:cursor-not-allowed disabled:opacity-50'
    >
      <svg
        xmlns='http://www.w3.org/2000/svg'
        viewBox='0 0 24 24'
        className='h-4 w-4'
        fill='none'
        stroke='currentColor'
        strokeWidth='2'
        strokeLinecap='round'
        strokeLinejoin='round'
        aria-hidden='true'
      >
        <path d='M22 2 11 13' />
        <path d='m22 2-7 20-4-9-9-4z' />
      </svg>
      <span className='sr-only'>Gửi</span>
    </button>
  )
}

function CustomComposerInput({ selectedImageFile }: { selectedImageFile: File | null }) {
  const composerRuntime = useComposerRuntime()

  return (
    <ComposerPrimitive.Input
      placeholder={selectedImageFile ? 'Nhập mô tả thêm hoặc nhấn Gửi...' : 'Nhập câu hỏi về sản phẩm...'}
      rows={1}
      maxRows={5}
      submitMode='enter'
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          const text = e.currentTarget.value

          if (!text.trim() && selectedImageFile) {
            e.preventDefault()
            composerRuntime.setText('📷 Tìm sản phẩm tương tự bằng ảnh')

            // Delay to let the state update before sending
            setTimeout(() => {
              composerRuntime.send()
            }, 50)
          }
        }
      }}
      className='min-h-[2.5rem] flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-dark outline-none placeholder:text-body/70 dark:text-white dark:placeholder:text-bodydark'
    />
  )
}

/* ─── Chat Message Item ─── */
function ChatMessageItem({
  message,
  isAiResponding,
  sentImagesMapRef,
  streamingMessageId,
  streamingText
}: {
  message: ThreadMessage & { isLast?: boolean }
  isAiResponding: boolean
  sentImagesMapRef: React.MutableRefObject<Map<string, string>>
  streamingMessageId: string | null
  streamingText: string
}) {
  const isUser = message.role === 'user'
  const sentImageUrl = isUser ? sentImagesMapRef.current.get(message.id) : undefined

  const isStreamingMessage = streamingMessageId && message.id === streamingMessageId

  const rawText = isStreamingMessage
    ? streamingText
    : message.content
        .filter(isTextPart)
        .map(part => part.text.trim())
        .join(' ')
        .trim()

  const assistantText = rawText
    .replace(/\n(\[.*?\]\(.*?\))/g, '\n\n$1')
    .trim()

  const showTypingAnimation = isAiResponding && !isUser && message.isLast && !assistantText

  const timeString = message.createdAt
    ? new Date(message.createdAt).toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit'
      })
    : ''

  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    if (!assistantText) return
    navigator.clipboard.writeText(assistantText)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <MessagePrimitive.Root className={`mb-3 flex items-end ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser ? (
        <span className='mr-2 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue/15 text-[10px] font-bold text-blue dark:bg-blue/20'>
          AI
        </span>
      ) : null}

      <div className={`flex flex-col gap-1 ${isUser ? 'max-w-[75%] items-end' : 'max-w-[85%] items-start'}`}>
        <div
          className={`rounded-2xl px-3.5 py-2.5 text-sm leading-6 shadow-sm w-fit ${
            isUser
              ? 'rounded-br-md bg-blue text-white'
              : 'rounded-bl-md border border-stroke bg-white text-body dark:border-strokedark dark:bg-meta-4 dark:text-bodydark'
          }`}
        >
          {showTypingAnimation ? (
            <span className='inline-flex items-center gap-2 text-xs'>
              <span className='inline-flex items-center gap-1.5'>
                <span className='h-2 w-2 animate-bounce rounded-full bg-blue [animation-delay:-0.32s]' />
                <span className='h-2 w-2 animate-bounce rounded-full bg-blue [animation-delay:-0.16s]' />
                <span className='h-2 w-2 animate-bounce rounded-full bg-blue' />
              </span>
              <span>AI đang trả lời...</span>
            </span>
          ) : (
            <div className='prose prose-sm max-w-none prose-headings:font-semibold prose-p:my-1 prose-ul:my-2 prose-ol:my-2 prose-li:my-0 prose-a:text-blue prose-a:underline dark:prose-invert'>
              {isUser ? (
                <div>
                  {sentImageUrl && (
                    <div className='mb-2'>
                      <img
                        src={sentImageUrl}
                        alt='Ảnh đính kèm'
                        className='h-28 w-28 rounded-lg object-cover border border-white/30 shadow-sm'
                      />
                    </div>
                  )}
                  <span className='whitespace-pre-wrap'>{assistantText}</span>
                </div>
              ) : (
                  <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    a: ({ node: _node, ...props }) => (
                      <a
                        {...props}
                        target='_blank'
                        rel='noopener noreferrer'
                        className='text-blue hover:underline font-medium transition-colors'
                      />
                    ),
                    strong: ({ node: _node, ...props }) => (
                      <strong {...props} className='font-bold text-dark dark:text-white' />
                    ),
                    ul: ({ node: _node, ...props }) => <ul {...props} className='list-disc pl-5 my-2 space-y-1' />,
                    ol: ({ node: _node, ...props }) => <ol {...props} className='list-decimal pl-5 my-2 space-y-1' />,
                    li: ({ node: _node, ...props }) => <li {...props} className='leading-relaxed' />,
                    p: ({ node: _node, ...props }) => <p {...props} className='my-2 leading-relaxed' />,
                    hr: ({ node: _node, ...props }) => (
                      <hr {...props} className='my-4 border-t border-blue/15 dark:border-strokedark' />
                    ),
                    img: ({ node: _node, ...props }) => (
                      <a href={props.src} target='_blank' rel='noopener noreferrer' className='block my-2 w-max rounded-lg overflow-hidden border border-stroke dark:border-strokedark shadow-sm transition-transform hover:scale-[1.02]'>
                        <img
                          {...props}
                          className='h-32 w-32 object-cover bg-white/50'
                          loading='lazy'
                        />
                      </a>
                    ),
                    table: ({ node: _node, ...props }) => (
                      <div className='w-full overflow-x-auto my-3'>
                        <table {...props} className='w-full border-collapse border border-stroke text-left text-sm dark:border-strokedark' />
                      </div>
                    ),
                    thead: ({ node: _node, ...props }) => <thead {...props} className='bg-gray-2 dark:bg-meta-4' />,
                    th: ({ node: _node, ...props }) => <th {...props} className='border border-stroke px-3 py-2 font-semibold text-dark dark:border-strokedark dark:text-white' />,
                    td: ({ node: _node, ...props }) => <td {...props} className='border border-stroke px-3 py-2 dark:border-strokedark' />,
                  }}
                >
                  {assistantText || 'Không có nội dung phản hồi.'}
                </ReactMarkdown>
              )}
            </div>
          )}
        </div>

        {/* Timestamp & Copy Button */}
        <div className={`flex items-center gap-2 px-1 text-[10px] text-body/70 dark:text-bodydark/70 ${isUser ? 'justify-end' : 'justify-start'}`}>
          {isUser ? (
            <>
              {assistantText && !showTypingAnimation && (
                <button
                  type='button'
                  onClick={handleCopy}
                  className='flex items-center gap-1 transition hover:text-blue dark:hover:text-blue'
                  title='Copy tin nhắn'
                >
                  {copied ? (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3 text-green"><path d="M20 6 9 17l-5-5"/></svg>
                      <span className="text-green">Đã copy</span>
                    </>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
                      <span>Copy</span>
                    </>
                  )}
                </button>
              )}
              {timeString && <span>{timeString}</span>}
            </>
          ) : (
            <>
              {timeString && <span>{timeString}</span>}
              {assistantText && !showTypingAnimation && (
                <button
                  type='button'
                  onClick={handleCopy}
                  className='flex items-center gap-1 transition hover:text-blue dark:hover:text-blue'
                  title='Copy tin nhắn'
                >
                  {copied ? (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3 text-green"><path d="M20 6 9 17l-5-5"/></svg>
                      <span className="text-green">Đã copy</span>
                    </>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
                      <span>Copy</span>
                    </>
                  )}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </MessagePrimitive.Root>
  )
}

export default function ProductChatWidget({ productId }: ProductChatWidgetProps) {
  const panelId = useId()
  const [open, setOpen] = useState(false)
  const [isAiResponding, setIsAiResponding] = useState(false)
  const [streamingText, setStreamingText] = useState('')
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null)

  // AbortController để huỷ request khi user click Cancel
  const abortControllerRef = useRef<AbortController | null>(null)

  // Stable local conversation ID to persist session tracking if unstable_threadId is undefined
  const localConversationIdRef = useRef<string>('')

  if (!localConversationIdRef.current) {
    localConversationIdRef.current = `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  // Image attachment state
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Track sent image previews keyed by user message text
  const sentImagesMapRef = useRef<Map<string, string>>(new Map())

  const handleImageUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]

    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert('Vui lòng chọn file ảnh (JPEG, PNG, GIF, WebP)')
      
return
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('File ảnh không được vượt quá 5MB')
      
return
    }

    const previewUrl = URL.createObjectURL(file)

    setImagePreview(previewUrl)
    setSelectedImageFile(file)

    if (fileInputRef.current) fileInputRef.current.value = ''
  }, [])

  const [dragCounter, setDragCounter] = useState(0)
  const isDragging = dragCounter > 0

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (e.dataTransfer.types && e.dataTransfer.types.includes('Files')) {
      setDragCounter(prev => prev + 1)
    }
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (e.dataTransfer.types && e.dataTransfer.types.includes('Files')) {
      setDragCounter(prev => Math.max(0, prev - 1))
    }
  }, [])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragCounter(0)

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0]

      if (!file.type.startsWith('image/')) {
        alert('Vui lòng chọn file ảnh (JPEG, PNG, GIF, WebP)')
        
return
      }

      if (file.size > 5 * 1024 * 1024) {
        alert('File ảnh không được vượt quá 5MB')
        
return
      }

      const previewUrl = URL.createObjectURL(file)

      setImagePreview(previewUrl)
      setSelectedImageFile(file)
    }
  }, [])

  const clearImage = useCallback(() => {
    // Don't revoke — kept for display in sent messages
    setImagePreview(null)
    setSelectedImageFile(null)
  }, [])

  const cancelRequest = useCallback(() => {
    abortControllerRef.current?.abort()
    abortControllerRef.current = null
  }, [])

  // Sync image state vào ref để modelAdapter đọc giá trị mới nhất
  // mà không cần nằm trong useMemo dependency (tránh recreate adapter → reset thread)
  const selectedImageFileRef = useRef<File | null>(null)
  const imagePreviewRef = useRef<string | null>(null)

  // Ref để tránh race condition khi gửi nhiều tin nhắn liên tiếp trong lúc stream đang chạy
  const currentRunIdRef = useRef<number>(0)

  selectedImageFileRef.current = selectedImageFile
  imagePreviewRef.current = imagePreview

  const modelAdapter = useMemo<ChatModelAdapter>(
    () => ({
      async *run(options: Parameters<NonNullable<ChatModelAdapter['run']>>[0]) {
        const { messages } = options
        const unstable_assistantMessageId = (options as { unstable_assistantMessageId?: string }).unstable_assistantMessageId
        const message = extractLastUserText(messages)
        const file = selectedImageFileRef.current
        const currentPreview = imagePreviewRef.current

        if (!message && !file) {
          yield {
            content: [{ type: 'text', text: 'Bạn chưa nhập nội dung hoặc chọn ảnh.' }]
          }

          return
        }

        setIsAiResponding(true)

        const lastUserMessage = [...messages].reverse().find(msg => msg.role === 'user')

        // Save the preview URL keyed by message id
        if (currentPreview && lastUserMessage?.id) {
          sentImagesMapRef.current.set(lastUserMessage.id, currentPreview)
        }

        // Clear the attachment (file & preview state) after capturing references
        if (file) clearImage()

        // Phân tách text placeholder để gửi message rỗng sang API
        const apiMessage = message === '📷 Tìm sản phẩm tương tự bằng ảnh' ? '' : message

        // Tạo AbortController mới cho mỗi request
        const controller = new AbortController()

        abortControllerRef.current = controller

        // Đánh dấu ID của lượt chạy hiện tại để tránh race condition
        const runId = ++currentRunIdRef.current

        try {
          const response = await aiChatService.send(
            {
              message: apiMessage || '',
              productId,
              locale: 'vi',
              conversationId: localConversationIdRef.current
            },
            file || undefined,
            controller.signal
          )

          const replyText = response.data?.reply?.trim() || 'Mình chưa có câu trả lời phù hợp lúc này.'

          // Kích hoạt local streaming state cho UI
          const targetMsgId = unstable_assistantMessageId || 'last-ai-msg'

          setStreamingMessageId(targetMsgId)
          setStreamingText('')

          // Tách từ để thực hiện fake streaming thông minh thích ứng theo độ dài văn bản
          const words = replyText.split(' ')
          const wordCount = words.length

          // Số lượng step tối thiểu là 15 và tối đa là 80 để cân bằng thời gian hiển thị
          const stepsCount = Math.min(80, Math.max(15, Math.ceil(wordCount / 2)))
          const wordsPerStep = Math.ceil(wordCount / stepsCount)
          const delay = 20

          let currentWordIndex = 0

          while (currentWordIndex < wordCount) {
            // Kiểm tra tín hiệu hủy bỏ hoặc race condition
            if (controller.signal.aborted || runId !== currentRunIdRef.current) {
              break
            }

            currentWordIndex += wordsPerStep
            const accumulatedText = words.slice(0, currentWordIndex).join(' ')

            setStreamingText(accumulatedText)

            yield {
              content: [{ type: 'text', text: accumulatedText }]
            }
            await new Promise((resolve) => setTimeout(resolve, delay))
          }
        } catch (error) {
          // Kiểm tra user đã huỷ request (qua signal hoặc error type từ axios)
          if (controller.signal.aborted || (error && (error as Error).name === 'CanceledError')) {
            yield {
              content: [{ type: 'text', text: 'Đã huỷ yêu cầu. Vui lòng gửi câu hỏi mới.' }]
            }

            return
          }

          const messageText =
            error && typeof error === 'object' && 'response' in error
              ? String((error as { response?: { data?: { message?: string } } }).response?.data?.message || '')
              : ''

          console.error('[AI Chat Widget] Lỗi chat API:', error)

          yield {
            content: [{ type: 'text', text: messageText || 'Xin lỗi, hệ thống tư vấn đang bận. Bạn thử lại sau vài giây nhé.' }]
          }
        } finally {
          // Reset local streaming states chỉ khi đây là lượt chạy hiện tại (tránh ghi đè khi spam tin nhắn)
          if (runId === currentRunIdRef.current) {
            setStreamingMessageId(null)
            setStreamingText('')
            abortControllerRef.current = null
          }

          // Delay tắt trạng thái responding để @assistant-ui/react kịp cập nhật nội dung trả về
          setTimeout(() => {
            if (runId === currentRunIdRef.current) {
              setIsAiResponding(false)
            }
          }, 150)
        }
      }
    }),
    [productId, clearImage]
  )

  const runtime = useLocalRuntime(modelAdapter)

  const launcherPositionClass = open ? '' : 'mb-16 sm:mb-14'

  const panelVisibilityClass = open
    ? 'translate-y-0 scale-100 opacity-100'
    : 'invisible translate-y-3 scale-95 opacity-0'

  const panelInteractionClass = open ? 'pointer-events-auto' : 'pointer-events-none'



  return (
    <div className='fixed right-4 z-[99999] pointer-events-none bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] sm:bottom-6 sm:right-6'>
      <div
        role='dialog'
        aria-labelledby={panelId}
        aria-hidden={!open}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`absolute bottom-[calc(100%+0.9rem)] right-0 flex h-[min(76dvh,42rem)] max-h-[calc(100dvh-10rem)] w-[min(calc(100vw-1rem),26rem)] origin-bottom-right flex-col overflow-hidden rounded-[1.25rem] border border-blue/20 bg-white shadow-[0_24px_70px_rgba(20,33,96,0.26)] transition-all duration-200 sm:h-[min(78vh,42rem)] dark:border-strokedark dark:bg-boxdark ${panelVisibilityClass} ${panelInteractionClass}`}
      >
        {isDragging && (
          <div className='absolute inset-0 z-50 flex flex-col items-center justify-center rounded-[1.25rem] bg-blue/10 backdrop-blur-sm border-2 border-dashed border-blue pointer-events-none'>
            <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' className='h-10 w-10 text-blue mb-2 animate-bounce'><path d='M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'/><polyline points='17 8 12 3 7 8'/><line x1='12' y1='3' x2='12' y2='15'/></svg>
            <p className='text-sm font-semibold text-blue'>Thả ảnh vào đây để tải lên</p>
          </div>
        )}
        <AssistantRuntimeProvider runtime={runtime}>
          <ThreadPrimitive.Root className='relative flex h-full min-h-0 flex-col bg-[radial-gradient(circle_at_top_right,rgba(60,80,224,0.10),transparent_45%),linear-gradient(to_bottom,#ffffff,#f7f9ff)] dark:bg-boxdark'>
            <div className='flex items-center justify-between border-b border-blue/15 bg-white/95 px-4 py-3 backdrop-blur dark:border-strokedark dark:bg-boxdark/95'>
              <div className='min-w-0'>
                <div className='flex items-center gap-2'>
                  <span className='h-2.5 w-2.5 rounded-full bg-green' aria-hidden='true' />
                  <h2 id={panelId} className='truncate text-sm font-semibold text-dark dark:text-white'>
                    AI tư vấn sản phẩm
                  </h2>
                </div>
                <p className='mt-1 truncate text-[11px] text-body dark:text-bodydark'>
                  Nhận ngay gợi ý sản phẩm phù hợp nhất với nhu cầu của bạn.
                </p>
              </div>

              <button
                type='button'
                onClick={() => setOpen(false)}
                className='rounded-md px-2 py-1 text-xs font-medium text-body transition hover:bg-black/5 dark:text-bodydark dark:hover:bg-white/10'
                aria-label='Đóng khung chat'
              >
                Đóng
              </button>
            </div>

            <ThreadPrimitive.Viewport className='min-h-0 flex-1 overflow-y-auto px-3 py-3 pb-2 sm:px-4'>
              <AuiIf condition={state => state.thread.isEmpty}>
                <div className='rounded-2xl border border-blue/20 bg-gradient-to-br from-white to-blue/5 p-4 text-sm text-body shadow-sm dark:border-blue/30 dark:bg-blue/10 dark:text-bodydark'>
                  <p className='font-medium text-dark dark:text-white'>Bạn có thể bắt đầu với:</p>
                  <div className='mt-3 flex flex-wrap gap-2'>
                    <ThreadPrimitive.Suggestion
                      prompt='Gợi ý sản phẩm giá rẻ dưới 500k'
                      send
                      className='rounded-full border border-blue/20 bg-white px-3 py-1.5 text-xs font-medium text-body transition hover:border-blue hover:text-blue dark:border-strokedark dark:bg-boxdark dark:text-bodydark'
                    >
                      Đồ giá rẻ
                    </ThreadPrimitive.Suggestion>
                    <ThreadPrimitive.Suggestion
                      prompt='So sánh 2 mẫu phù hợp nhu cầu gaming'
                      send
                      className='rounded-full border border-blue/20 bg-white px-3 py-1.5 text-xs font-medium text-body transition hover:border-blue hover:text-blue dark:border-strokedark dark:bg-boxdark dark:text-bodydark'
                    >
                      So sánh gaming
                    </ThreadPrimitive.Suggestion>
                    <ThreadPrimitive.Suggestion
                      prompt='Tư vấn sản phẩm phù hợp cho học tập và văn phòng'
                      send
                      className='rounded-full border border-blue/20 bg-white px-3 py-1.5 text-xs font-medium text-body transition hover:border-blue hover:text-blue dark:border-strokedark dark:bg-boxdark dark:text-bodydark'
                    >
                      Nhu cầu học tập
                    </ThreadPrimitive.Suggestion>
                  </div>
                </div>
              </AuiIf>

              <ThreadPrimitive.Messages>
                {({ message }) => (
                  <ChatMessageItem
                    message={message}
                    isAiResponding={isAiResponding}
                    sentImagesMapRef={sentImagesMapRef}
                    streamingMessageId={streamingMessageId}
                    streamingText={streamingText}
                  />
                )}
              </ThreadPrimitive.Messages>
            </ThreadPrimitive.Viewport>

            {/* Image attachment preview */}
            {imagePreview && (
              <div className='border-t border-blue/10 px-3 pt-2 pb-1'>
                <div className='flex items-center gap-2 rounded-lg bg-gray/50 px-2 py-1.5 dark:bg-meta-4/50 w-max border border-stroke dark:border-strokedark'>
                  <div className='relative'>
                    <img
                      src={imagePreview}
                      alt='Preview'
                      className='h-12 w-12 rounded bg-white object-cover shadow-sm'
                    />
                  </div>
                  <div className='pl-1 text-xs text-body dark:text-bodydark'>
                    <span className='font-medium'>Đã đính kèm ảnh</span>
                  </div>
                  <button
                    type='button'
                    onClick={clearImage}
                    className='ml-1 rounded-full p-1 text-body/80 hover:bg-black/10 hover:text-danger dark:text-bodydark/80 dark:hover:bg-white/10'
                    aria-label='Xóa ảnh đính kèm'
                  >
                    <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='currentColor' className='h-4 w-4'>
                      <path d='M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z' />
                    </svg>
                  </button>
                </div>
              </div>
            )}

            <div className='border-t border-blue/10 bg-white/95 p-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] backdrop-blur sm:pb-3 dark:border-strokedark dark:bg-boxdark/95'>
              <div className='mb-2 flex justify-end'>
                <ThreadPrimitive.ScrollToBottom className='rounded-full border border-blue/20 bg-white/95 px-3 py-1 text-xs font-semibold text-body shadow-sm transition hover:border-blue hover:text-blue dark:border-strokedark dark:bg-boxdark dark:text-bodydark'>
                  Tin mới
                </ThreadPrimitive.ScrollToBottom>
              </div>

              <ComposerPrimitive.Root className='flex items-center gap-2 rounded-xl border border-blue/15 bg-white px-2 py-2 shadow-[0_8px_24px_rgba(38,57,169,0.12)] dark:border-strokedark dark:bg-boxdark'>
                {/* Image upload button */}
                <input
                  ref={fileInputRef}
                  type='file'
                  accept='image/*'
                  className='hidden'
                  onChange={handleImageUpload}
                />
                <button
                  type='button'
                  onClick={() => fileInputRef.current?.click()}
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition ${
                    selectedImageFile
                      ? 'bg-blue/15 text-blue'
                      : 'text-body hover:bg-blue/10 hover:text-blue dark:text-bodydark dark:hover:bg-white/10'
                  }`}
                  title='Tìm bằng ảnh'
                  aria-label='Upload ảnh để tìm sản phẩm'
                >
                  <svg
                    xmlns='http://www.w3.org/2000/svg'
                    viewBox='0 0 24 24'
                    className='h-5 w-5'
                    fill='none'
                    stroke='currentColor'
                    strokeWidth='1.8'
                    strokeLinecap='round'
                    strokeLinejoin='round'
                    aria-hidden='true'
                  >
                    <rect x='3' y='3' width='18' height='18' rx='2' ry='2' />
                    <circle cx='8.5' cy='8.5' r='1.5' />
                    <path d='m21 15-5-5L5 21' />
                  </svg>
                </button>

                <CustomComposerInput selectedImageFile={selectedImageFile} />

                {/* Custom send button: enabled when has text OR image */}
                <CustomSendButton
                  hasImage={!!selectedImageFile}
                  isAiResponding={isAiResponding}
                  onCancel={cancelRequest}
                />
              </ComposerPrimitive.Root>

              <p className='mt-2 px-1 text-center text-[11px] text-body/75 dark:text-bodydark/75'>
                AI có thể sai trong một số trường hợp, bạn nên kiểm tra lại thông tin quan trọng.
              </p>
            </div>
          </ThreadPrimitive.Root>
        </AssistantRuntimeProvider>
      </div>

      <button
        type='button'
        aria-expanded={open}
        aria-label={open ? 'Đóng chat AI tư vấn' : 'Mở chat AI tư vấn'}
        title='AI tư vấn'
        onClick={() => setOpen(value => !value)}
        className={`pointer-events-auto group flex h-14 w-14 items-center justify-center rounded-full bg-blue text-white shadow-[0_10px_30px_rgba(60,80,224,0.35)] transition hover:translate-y-[-1px] hover:bg-blue-dark ${launcherPositionClass}`}
      >
        <svg
          xmlns='http://www.w3.org/2000/svg'
          viewBox='0 0 24 24'
          className='h-6 w-6'
          fill='none'
          stroke='currentColor'
          strokeWidth='1.8'
          strokeLinecap='round'
          strokeLinejoin='round'
          aria-hidden='true'
        >
          <path d='M12 3l1 2.6L15.6 7l-2.6 1L12 10.6 11 8 8.4 7 11 5.6 12 3z' fill='currentColor' stroke='none' />
          <path d='M5 14a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2a4 4 0 0 1-4 4h-3.6L8 22v-2H9a4 4 0 0 1-4-4z' />
          <circle cx='10' cy='15' r='1' fill='currentColor' stroke='none' />
          <circle cx='14' cy='15' r='1' fill='currentColor' stroke='none' />
        </svg>
        <span className='sr-only'>AI tư vấn</span>
      </button>
    </div>
  )
}
