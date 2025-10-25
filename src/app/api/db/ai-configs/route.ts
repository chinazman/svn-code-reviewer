import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db';

export async function GET() {
  try {
    const db = getDatabase();
    const configs = await db.getAIConfigs();
    return NextResponse.json({ configs });
  } catch (error: any) {
    console.error('Database error:', error);
    return NextResponse.json({ error: '获取AI配置失败' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const config = await request.json();
    const db = getDatabase();
    const id = await db.addAIConfig(config);
    return NextResponse.json({ id });
  } catch (error: any) {
    console.error('Database error:', error);
    return NextResponse.json({ error: '添加AI配置失败' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { id, updates } = await request.json();
    const db = getDatabase();
    await db.updateAIConfig(id, updates);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Database error:', error);
    return NextResponse.json({ error: '更新AI配置失败' }, { status: 500 });
  }
}
