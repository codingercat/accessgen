"use client";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, X, ImageIcon } from "lucide-react";
import clsx from "clsx";
interface Props { onUploaded:(f:{id:string;original_filename:string;url:string})=>void; uploadFn:(f:File)=>Promise<{id:string;original_filename:string;url:string}>; }
export default function ImageDropzone({ onUploaded, uploadFn }: Props) {
  const [preview, setPreview] = useState<string|null>(null);
  const [filename, setFilename] = useState<string|null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string|null>(null);
  const onDrop = useCallback(async (accepted: File[]) => {
    const file = accepted[0]; if (!file) return;
    setError(null); setPreview(URL.createObjectURL(file)); setFilename(file.name); setUploading(true);
    try { const result = await uploadFn(file); onUploaded(result); }
    catch(err:any) { setError(err.message||"Upload failed"); setPreview(null); setFilename(null); }
    finally { setUploading(false); }
  }, [uploadFn, onUploaded]);
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept:{"image/*":[".jpg",".jpeg",".png",".webp",".gif",".bmp"]}, maxSize:20*1024*1024, maxFiles:1
  });
  const clear = () => { setPreview(null); setFilename(null); setError(null); };
  if (preview) return (
    <div className="relative rounded-xl border border-[var(--border)] overflow-hidden bg-[var(--bg-surface)]">
      <img src={preview} alt="Uploaded image preview" className="w-full max-h-64 object-contain"/>
      {uploading && <div className="absolute inset-0 bg-black/60 flex items-center justify-center"><div className="text-sm text-white flex items-center gap-2"><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>Uploading...</div></div>}
      {!uploading && <button onClick={clear} className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 hover:bg-black/80 flex items-center justify-center transition-colors"><X size={13} className="text-white"/></button>}
      {filename && <div className="px-3 py-2 border-t border-[var(--border)] text-xs text-[var(--text-muted)] flex items-center gap-1.5"><ImageIcon size={11}/>{filename}</div>}
    </div>
  );
  return (
    <div>
      <div {...getRootProps()} className={clsx("border-2 border-dashed rounded-xl px-6 py-10 text-center cursor-pointer transition-colors",
        isDragActive?"border-[var(--accent)] bg-[var(--accent-muted)]":"border-[var(--border)] hover:border-[var(--border-bright)] bg-[var(--bg-surface)]")}>
        <input {...getInputProps()}/>
        <div className="flex flex-col items-center gap-3">
          <div className={clsx("w-10 h-10 rounded-full flex items-center justify-center transition-colors",isDragActive?"bg-[var(--accent)] text-white":"bg-[var(--bg-elevated)] text-[var(--text-muted)]")}><Upload size={18}/></div>
          <div><div className="text-sm font-medium">{isDragActive?"Drop it here":"Drop image or click to browse"}</div><div className="text-xs text-[var(--text-muted)] mt-1">JPG, PNG, WebP, GIF — max 20MB</div></div>
        </div>
      </div>
      {error && <p className="text-xs text-[var(--error)] mt-2">{error}</p>}
    </div>
  );
}
