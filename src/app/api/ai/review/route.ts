import { NextRequest, NextResponse } from 'next/server';
import { AIAdapterFactory } from '@/lib/ai/base';

export async function POST(request: NextRequest) {
  try {
    const { context, config } = await request.json();
    
    if (!context || !config) {
      return NextResponse.json({ error: '缺少必要参数' }, { status: 400 });
    }

    const adapter = AIAdapterFactory.create(config);
    const result = await adapter.review(context);
    
    return NextResponse.json({ result });
  } catch (error: any) {
    console.error('AI review error:', error);
    return NextResponse.json({ 
      error: 'AI审核失败: ' + error.message 
    }, { status: 500 });
  }
}
