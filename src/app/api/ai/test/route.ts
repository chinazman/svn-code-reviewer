import { NextRequest, NextResponse } from 'next/server';
import { AIAdapterFactory } from '@/lib/ai/base';

export async function POST(request: NextRequest) {
  try {
    const { config } = await request.json();
    
    if (!config) {
      return NextResponse.json({ error: '缺少AI配置' }, { status: 400 });
    }

    const adapter = AIAdapterFactory.create(config);
    const success = await adapter.testConnection();
    
    return NextResponse.json({ success });
  } catch (error: any) {
    console.error('AI test error:', error);
    return NextResponse.json({ 
      error: 'AI连接测试失败: ' + error.message 
    }, { status: 500 });
  }
}
