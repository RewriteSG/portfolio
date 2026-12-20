// Expose a requested HTTP byte range as an independent, seekable response body.
internal sealed class MediaRangeStream(Stream source, long start, long length) : Stream
{
    private long position;
    public override bool CanRead => true;
    public override bool CanSeek => true;
    public override bool CanWrite => false;
    public override long Length => length;
    public override long Position
    {
        get => position;
        set => Seek(value, SeekOrigin.Begin);
    }
    public override int Read(byte[] buffer, int offset, int count)
    {
        if (position >= length) return 0;
        source.Position = start + position;
        int read = source.Read(buffer, offset, (int)Math.Min(count, length - position));
        position += read;
        return read;
    }
    public override long Seek(long offset, SeekOrigin origin)
    {
        long next = origin switch
        {
            SeekOrigin.Begin => offset,
            SeekOrigin.Current => position + offset,
            SeekOrigin.End => length + offset,
            _ => throw new ArgumentOutOfRangeException(nameof(origin))
        };
        if (next < 0) throw new IOException("Cannot seek before the response body.");
        return position = next;
    }
    public override void Flush() { }
    public override void SetLength(long value) => throw new NotSupportedException();
    public override void Write(byte[] buffer, int offset, int count) => throw new NotSupportedException();
    protected override void Dispose(bool disposing)
    {
        if (disposing) source.Dispose();
        base.Dispose(disposing);
    }
}
