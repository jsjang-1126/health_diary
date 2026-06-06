"use client";

import React, { useEffect, useRef, useState } from 'react';

type Props = {
  onResult: (text: string) => void;
  onClose?: () => void;
};

export default function QRScanner({ onResult, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [qrScanner, setQrScanner] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let QrScanner: any;

    const init = async () => {
      try {
        QrScanner = (await import('qr-scanner')).default;
        // Use CDN worker path to avoid bundling issues
        (QrScanner as any).WORKER_PATH = 'https://unpkg.com/qr-scanner@1.4.2/qr-scanner-worker.min.js';

        if (!videoRef.current) return;

        const scanner = new QrScanner(videoRef.current, (result: string) => {
          if (!active) return;
          onResult(result);
        });

        setQrScanner(scanner);

        const hasCamera = await QrScanner.hasCamera();
        if (!hasCamera) {
          setError('카메라를 찾을 수 없습니다. 파일 업로드를 사용하세요.');
        } else {
          await scanner.start();
        }
      } catch (err) {
        setError('QR 스캐너 초기화 오류');
      }
    };

    void init();

    return () => {
      active = false;
      if (qrScanner) {
        try {
          qrScanner.stop();
        } catch {}
      }
    };
  }, []);

  const stop = () => {
    if (qrScanner) {
      try {
        qrScanner.stop();
      } catch {}
    }
    if (onClose) onClose();
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const QrScanner = (await import('qr-scanner')).default;
      QrScanner.WORKER_PATH = 'https://unpkg.com/qr-scanner@1.4.2/qr-scanner-worker.min.js';
      const result = await QrScanner.scanImage(file);
      onResult(result || '');
    } catch (err) {
      setError('파일 스캔 실패');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">QR 스캔</h3>
          <button onClick={stop} className="text-sm text-slate-600">
            닫기
          </button>
        </div>

        <div className="mt-3">
          <video ref={videoRef} className="w-full rounded-lg bg-black" playsInline />
        </div>

        <div className="mt-3 flex items-center gap-3">
          <label className="cursor-pointer rounded-md bg-slate-100 px-3 py-2 text-sm">
            파일로 스캔
            <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
          </label>
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
        </div>
      </div>
    </div>
  );
}
