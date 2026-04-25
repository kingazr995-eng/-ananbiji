import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { messages, apiKey } = await request.json();
    
    if (!apiKey) {
      return NextResponse.json({ error: 'API Key未配置' }, { status: 400 });
    }

    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages,
        temperature: 0.7,
        max_tokens: 2000
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return NextResponse.json(
        { error: errorData.error?.message || `API错误: ${response.status}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
    
  } catch (error) {
    console.error('API代理错误:', error);
    return NextResponse.json(
      { error: '网络请求失败，请检查网络连接' },
      { status: 500 }
    );
  }
}