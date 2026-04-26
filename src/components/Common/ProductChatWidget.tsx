'use client'

import { useId, useMemo, useState } from 'react'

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
  useLocalRuntime
} from '@assistant-ui/react'

import { aiChatService } from '@/services/aiChat.service'
import type { AiChatSource } from '@/types/aiChat.type'

type ProductChatWidgetProps = {
  productId?: number
}

type ThreadContentPart = ThreadMessage['content'][number]

const isTextPart = (part: any): part is { type: 'text'; text: string } => {
  return part?.type === 'text' && typeof part?.text === 'string'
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

export default function ProductChatWidget({ productId }: ProductChatWidgetProps) {
  const panelId = useId()
  const [open, setOpen] = useState(false)
  const [isAiResponding, setIsAiResponding] = useState(false)

  const modelAdapter = useMemo<ChatModelAdapter>(
    () => ({
      async run({ messages, unstable_threadId }) {
        const message = extractLastUserText(messages)

        if (!message) {
          return {
            content: [
              {
                type: 'text',
                text: 'Mình chưa nhận được nội dung câu hỏi. Bạn gửi lại giúp mình nhé.'
              }
            ]
          }
        }

        setIsAiResponding(true)

        try {
          const response = await aiChatService.send({
            message,
            productId,
            locale: 'vi',
            conversationId: unstable_threadId
          })

          const replyText = response.data?.reply?.trim() || 'Mình chưa có câu trả lời phù hợp lúc này.'

          return {
            content: [
              {
                type: 'text',
                text: replyText
              }
            ]
          }
        } catch (error) {
          const messageText =
            error &&
            typeof error === 'object' &&
            'response' in error &&
            error.response &&
            typeof error.response === 'object' &&
            'data' in error.response
              ? String((error.response as { data?: { message?: string } }).data?.message || '')
              : ''

          return {
            content: [
              {
                type: 'text',
                text: messageText || 'Xin lỗi, hệ thống tư vấn đang bận. Bạn thử lại sau vài giây nhé.'
              }
            ]
          }
        } finally {
          setIsAiResponding(false)
        }
      }
    }),
    [productId]
  )

  const runtime = useLocalRuntime(modelAdapter)

  const launcherPositionClass = open ? '' : 'mb-16 sm:mb-14'

  const panelVisibilityClass = open
    ? 'translate-y-0 scale-100 opacity-100'
    : 'invisible translate-y-3 scale-95 opacity-0'

  const panelInteractionClass = open ? 'pointer-events-auto' : 'pointer-events-none'

  return (
    <div className='fixed right-4 z-[1000] pointer-events-none bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] sm:bottom-6 sm:right-6'>
      <div
        role='dialog'
        aria-labelledby={panelId}
        aria-hidden={!open}
        className={`absolute bottom-[calc(100%+0.9rem)] right-0 flex h-[min(76dvh,42rem)] max-h-[calc(100dvh-7.5rem)] w-[min(calc(100vw-1rem),26rem)] origin-bottom-right flex-col overflow-hidden rounded-[1.25rem] border border-blue/20 bg-white shadow-[0_24px_70px_rgba(20,33,96,0.26)] transition-all duration-200 sm:h-[min(78vh,42rem)] dark:border-strokedark dark:bg-boxdark ${panelVisibilityClass} ${panelInteractionClass}`}
      >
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
                  Gợi ý theo dữ liệu cửa hàng theo ngữ cảnh chat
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
                {({ message }) => {
                  const isUser = message.role === 'user'

                  const assistantText = message.content
                    .filter(isTextPart)
                    .map(part => part.text.trim())
                    .join(' ')
                    .replace(/\n(\[.*?\]\(.*?\))/g, '\n\n$1') // Force double newline before links that start on a new line
                    .trim()

                  const showTypingAnimation = isAiResponding && !isUser && message.isLast && !assistantText

                  return (
                    <MessagePrimitive.Root
                      className={`mb-3 flex items-end ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      {!isUser ? (
                        <span className='mr-2 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue/15 text-[10px] font-bold text-blue dark:bg-blue/20'>
                          AI
                        </span>
                      ) : null}

                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-6 shadow-sm ${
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
                              <span className='whitespace-pre-wrap'>{assistantText}</span>
                            ) : (
                              <ReactMarkdown
                                remarkPlugins={[remarkGfm]}
                                components={{
                                  a: ({ node, ...props }) => (
                                    <a
                                      {...props}
                                      target='_blank'
                                      rel='noopener noreferrer'
                                      className='text-blue hover:underline font-medium transition-colors'
                                    />
                                  ),
                                  strong: ({ node, ...props }) => (
                                    <strong {...props} className='font-bold text-dark dark:text-white' />
                                  ),
                                  ul: ({ node, ...props }) => (
                                    <ul {...props} className='list-disc pl-5 my-2 space-y-1' />
                                  ),
                                  ol: ({ node, ...props }) => (
                                    <ol {...props} className='list-decimal pl-5 my-2 space-y-1' />
                                  ),
                                  li: ({ node, ...props }) => <li {...props} className='leading-relaxed' />,
                                  p: ({ node, ...props }) => <p {...props} className='my-2 leading-relaxed' />,
                                  hr: ({ node, ...props }) => (
                                    <hr {...props} className='my-4 border-t border-blue/15 dark:border-strokedark' />
                                  )
                                }}
                              >
                                {assistantText}
                              </ReactMarkdown>
                            )}
                          </div>
                        )}
                      </div>
                    </MessagePrimitive.Root>
                  )
                }}
              </ThreadPrimitive.Messages>
            </ThreadPrimitive.Viewport>

            <div className='border-t border-blue/10 bg-white/95 p-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] backdrop-blur sm:pb-3 dark:border-strokedark dark:bg-boxdark/95'>
              <div className='mb-2 flex justify-end'>
                <ThreadPrimitive.ScrollToBottom className='rounded-full border border-blue/20 bg-white/95 px-3 py-1 text-xs font-semibold text-body shadow-sm transition hover:border-blue hover:text-blue dark:border-strokedark dark:bg-boxdark dark:text-bodydark'>
                  Tin mới
                </ThreadPrimitive.ScrollToBottom>
              </div>

              <ComposerPrimitive.Root className='flex items-end gap-2 rounded-xl border border-blue/15 bg-white px-2 py-2 shadow-[0_8px_24px_rgba(38,57,169,0.12)] dark:border-strokedark dark:bg-boxdark'>
                <ComposerPrimitive.Input
                  placeholder='Nhập câu hỏi về sản phẩm...'
                  rows={1}
                  maxRows={5}
                  submitMode='enter'
                  className='min-h-[2.5rem] flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-dark outline-none placeholder:text-body/70 dark:text-white dark:placeholder:text-bodydark'
                />
                <ComposerPrimitive.Send className='inline-flex h-10 w-10 items-center justify-center rounded-lg bg-blue text-white transition hover:bg-blue-dark disabled:cursor-not-allowed disabled:opacity-50'>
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
                </ComposerPrimitive.Send>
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
